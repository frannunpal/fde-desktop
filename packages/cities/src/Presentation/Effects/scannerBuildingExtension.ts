/**
 * ScannerBuildingExtension — deck.gl LayerExtension for the cyberpunk scanner effect.
 *
 * Renders a procedural dot-grid texture on building surfaces plus a horizontal
 * scanner plane that sweeps up/down across the city.
 *
 * When this extension is active, the layer must be created with:
 *   shadowEnabled: false
 *   material: { ambient: 1, diffuse: 0, shininess: 0 }
 * to avoid conflicts with the shadow and lighting pipelines.
 *
 * Time is driven externally via the `scanTimeRef` module-level ref, updated
 * each frame by `useScannerTime`. This avoids React state changes and layer
 * rebuilds on every frame.
 */

import { LayerExtension } from '@deck.gl/core';

// ─── Time ref (written by useScannerTime RAF loop) ─────────────────────────

export const scanTimeRef = { current: 0 };

// ─── Shader module ─────────────────────────────────────────────────────────

const scannerModule = {
  name: 'scanner',
  vs: /* glsl */ `
layout(std140) uniform scannerUniforms {
  vec4  dotColor;      // rgb + dotOpacity in w
  vec4  scanColor;     // rgb + scanSpeed in w
  float dotDensity;
  float scanRangeMax;  // meters
  float time;
  float enabled;
  float metersPerUnit; // 1 / commonUnitsPerMeter.z — converts common-space Z to meters
  float _pad0;         // std140 alignment padding
  float _pad1;
  float _pad2;
} scanner;

out vec3 scan_vPos;
out vec3 scan_vNormal;
out vec3 scan_vWorld; // geometry.worldPosition (lon/lat/elev) for stable world-space UVs
`,
  fs: /* glsl */ `
layout(std140) uniform scannerUniforms {
  vec4  dotColor;      // rgb + dotOpacity in w
  vec4  scanColor;     // rgb + scanSpeed in w
  float dotDensity;
  float scanRangeMax;  // meters
  float time;
  float enabled;
  float metersPerUnit; // 1 / commonUnitsPerMeter.z — converts common-space Z to meters
  float _pad0;
  float _pad1;
  float _pad2;
} scanner;

in vec3 scan_vPos;
in vec3 scan_vNormal;
in vec3 scan_vWorld;
`,
  uniformTypes: {
    dotColor: 'vec4<f32>',
    scanColor: 'vec4<f32>',
    dotDensity: 'f32',
    scanRangeMax: 'f32',
    time: 'f32',
    enabled: 'f32',
    metersPerUnit: 'f32',
    _pad0: 'f32',
    _pad1: 'f32',
    _pad2: 'f32',
  } as const,
};

// ─── Types ─────────────────────────────────────────────────────────────────

export type ScannerBuildingExtensionOptions = {
  dotColor?: [number, number, number];
  dotDensity?: number;
  dotOpacity?: number;
  scanColor?: [number, number, number];
  scanSpeed?: number;
  /** Maximum building height in deck.gl common-space units (meters) */
  scanRangeMax?: number;
  enabled?: boolean;
};

// ─── Defaults ──────────────────────────────────────────────────────────────

const defaultProps = {
  dotColor: { type: 'array', value: [0.26, 0.43, 0.52] as [number, number, number] },
  dotDensity: { type: 'number', value: 12.0 },
  dotOpacity: { type: 'number', value: 0.4 },
  scanColor: { type: 'array', value: [0.0, 0.8, 1.0] as [number, number, number] },
  scanSpeed: { type: 'number', value: 0.7 },
  scanRangeMax: { type: 'number', value: 50.0 },
  enabled: { type: 'boolean', value: true },
};

// ─── Extension ─────────────────────────────────────────────────────────────

export class ScannerBuildingExtension extends LayerExtension<ScannerBuildingExtensionOptions> {
  static defaultProps = defaultProps;
  static extensionName = 'ScannerBuildingExtension';

  getShaders(): any {
    return {
      modules: [scannerModule],
      inject: {
        // Assign world-space position and normal as varyings for the fragment shader.
        // geometry.position is the vertex position in common space (meters, Z-up).
        // geometry.normal is set by SolidPolygonLayer before this hook runs.
        'vs:DECKGL_FILTER_COLOR': `
          {
            // Reconstruct absolute common-space position by adding back the
            // coordinateOrigin that WEB_MERCATOR_AUTO_OFFSET subtracted.
            // This makes scan_vPos world-fixed regardless of camera pan/zoom.
            scan_vPos    = geometry.position.xyz + project.coordinateOrigin;
            scan_vNormal = geometry.normal;
            scan_vWorld  = geometry.worldPosition;
          }
        `,

        // Dot grid + scanner sweep in the fragment shader.
        // scan_vPos is in deck.gl common space; multiply by metersPerUnit to get meters.
        // metersPerUnit = 1 / commonUnitsPerMeter.z, uploaded each frame from draw().
        // color is fragColor interpolated from vColor — += composites over base.
        'fs:DECKGL_FILTER_COLOR': `
          if (scanner.enabled > 0.5) {
            // scan_vPos is absolute common-space (coordinateOrigin already added in VS).
            // Convert to metres using metersPerUnit so all comparisons are in metres.
            vec3 scan_posM = scan_vPos * scanner.metersPerUnit;

            // ── Face-normal UV selection (world-fixed metres) ─────────────────
            float scan_nLen = length(scan_vNormal);
            vec2 surfaceUV;
            if (scan_nLen > 0.001) {
              vec3 scan_absN = abs(scan_vNormal / scan_nLen);
              if (scan_absN.z > scan_absN.x && scan_absN.z > scan_absN.y) {
                surfaceUV = scan_posM.xy;              // roof/floor  (Z-normal)
              } else if (scan_absN.x > scan_absN.y) {
                surfaceUV = scan_posM.zy;              // E/W walls   (X-normal)
              } else {
                surfaceUV = scan_posM.xz;              // N/S walls   (Y-normal)
              }
            } else {
              surfaceUV = scan_posM.xz;                // fallback: top-down
            }

            // ── Anti-aliased dot grid ─────────────────────────────────────────
            // Grid pitch: 1 dot every 2m (fixed). dotDensity (2-24) controls the
            // dot radius as a fraction of the cell: radius = dotDensity/48.0
            // → slider min(2)=tiny points, slider max(24)=large circles ~half cell
            const float GRID_PITCH = 0.5;  // 1/meters between dot centres
            vec2  scaledUV       = surfaceUV * GRID_PITCH;
            vec2  gridUV         = fract(scaledUV) - 0.5;
            float dotRadius      = scanner.dotDensity / 48.0;
            float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
            float blur           = max(pixelFootprint * 0.8, 0.01);
            float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
            // Fade to average fill when pixel covers multiple cells
            dotPat = mix(dotPat, dotRadius * dotRadius * 4.0, smoothstep(0.15, 0.6, pixelFootprint));

            // ── Scanner sweep (bottom-to-top, heights in meters) ─────────────
            // scanner.scanColor.w holds scanSpeed
            float scanSpeed = scanner.scanColor.w;
            float cycle     = mod(scanner.time * scanSpeed, 6.0);
            // Sweep from ground (0) to scanRangeMax over 4s, pause 2s at top
            float scanZ     = (cycle < 4.0)
              ? (scanner.scanRangeMax * cycle * 0.25)
              : 1.0e9;
            float scanEnv   = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
            float dScan     = abs(scan_posM.z - scanZ);

            // ── Lambert lighting + dot composite (mirrors ejemplo.js) ───────
            // Building base: very dark tint of dotColor (like buildingColor='#1b202d')
            vec3 scan_buildingBase = scanner.dotColor.rgb * 0.12;
            vec3 scan_dotLayer     = scanner.dotColor.rgb * dotPat * scanner.dotColor.w;
            vec3 scan_matColor     = scan_buildingBase + scan_dotLayer;

            // Scanner glow and core on top of material
            float scan_core = smoothstep(0.15, 0.0, dScan);
            float scan_glow = smoothstep(2.0,  0.0, dScan);
            scan_matColor += scanner.scanColor.rgb * scan_core * 4.0 * scanEnv;
            scan_matColor += scanner.scanColor.rgb * scan_glow * dotPat * 2.5 * scanEnv;

            // Lambert: fixed light direction (same as ejemplo.js: vec3(0.8, 0.6, -0.4))
            // scan_vNormal is in deck.gl common space (Z-up); remap to Y-up for lighting
            vec3 scan_n    = length(scan_vNormal) > 0.001 ? normalize(scan_vNormal) : vec3(0.0, 0.0, 1.0);
            vec3 scan_nYup = vec3(scan_n.x, scan_n.z, -scan_n.y); // Z-up → Y-up
            vec3 scan_L    = normalize(vec3(0.8, 0.6, -0.4));
            float scan_diff = max(dot(scan_nYup, scan_L), 0.0);

            // color = materialColor * diff + materialColor * 0.3  (ejemplo.js line 209)
            color.rgb = scan_matColor * scan_diff + scan_matColor * 0.3;
          }
        `,
      },
    };
  }

  draw(this: any, _params: unknown, _extension: ScannerBuildingExtension): void {
    const dotColorRgb: [number, number, number] =
      this.props.dotColor ?? defaultProps.dotColor.value;
    const dotDensity: number = this.props.dotDensity ?? defaultProps.dotDensity.value;
    const dotOpacity: number = this.props.dotOpacity ?? defaultProps.dotOpacity.value;
    const scanColorRgb: [number, number, number] =
      this.props.scanColor ?? defaultProps.scanColor.value;
    const scanSpeed: number = this.props.scanSpeed ?? defaultProps.scanSpeed.value;
    const scanRangeMax: number = this.props.scanRangeMax ?? defaultProps.scanRangeMax.value;
    const enabled: boolean = this.props.enabled ?? defaultProps.enabled.value;

    // metersPerUnit: convert common-space Z back to meters.
    // The project module's commonUnitsPerMeter.z tells how many common units per meter.
    // We want the inverse so the FS can do posMeters = posCommon * metersPerUnit.
    // Viewport is available via this.context in deck.gl LayerExtension draw().
    const viewport = (this as any).context?.viewport;
    const unitsPerMeter: number = viewport?.distanceScales?.unitsPerMeter?.[2] ?? 1.0;
    const metersPerUnit = unitsPerMeter > 1e-9 ? 1.0 / unitsPerMeter : 1.0;

    const scannerProps = {
      scanner: {
        // Pack dotOpacity into dotColor.w and scanSpeed into scanColor.w
        // to avoid std140 vec3 padding issues
        dotColor: [dotColorRgb[0], dotColorRgb[1], dotColorRgb[2], dotOpacity] as [
          number,
          number,
          number,
          number,
        ],
        scanColor: [scanColorRgb[0], scanColorRgb[1], scanColorRgb[2], scanSpeed] as [
          number,
          number,
          number,
          number,
        ],
        dotDensity,
        scanRangeMax,
        time: scanTimeRef.current,
        enabled: enabled ? 1.0 : 0.0,
        metersPerUnit,
        _pad0: 0,
        _pad1: 0,
        _pad2: 0,
      },
    };

    const models: any[] = this.getModels ? this.getModels() : [];
    if (models.length > 0) {
      for (const model of models) {
        model.shaderInputs?.setProps(scannerProps);
      }
    } else {
      this.setShaderModuleProps(scannerProps);
    }
  }
}
