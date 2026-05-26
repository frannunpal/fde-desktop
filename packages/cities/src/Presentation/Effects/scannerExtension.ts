/**
 * ScannerExtension — deck.gl LayerExtension for scanner dot pattern + scan line
 * on geometry surfaces.
 *
 * Renders a grid of dots on building/terrain faces projected in surface-local UV
 * coordinates (derived from geometry.worldPosition + normal). A moving scan line
 * sweeps vertically through the scene, tinting faces it passes through.
 *
 * Designed to be applied to SolidPolygonLayer / GeoJsonLayer extruded meshes
 * (building-mesh, park-mesh).
 *
 * Usage:
 *   new SolidPolygonLayer({
 *     extensions: [new ScannerExtension()],
 *     scannerEnabled: true,
 *     scannerDotDensity: 12,
 *     scannerDotColor: '#436e84',
 *     scannerScanColor: '#00ccff',
 *     scannerSpeed: 0.7,
 *   })
 */

import { LayerExtension } from '@deck.gl/core';
import type { UpdateParameters } from '@deck.gl/core';
import { hexToRgb } from '../SceneGraph/colorUtils';

// ─── Shader module ──────────────────────────────────────────────────────────

const scannerModule = {
  name: 'scanner',
  vs: /* glsl */ `
layout(std140) uniform scannerUniforms {
  float u_enabled;
  float u_dotDensity;
  float u_scanY;
  float u_scanLineWidth;
  float u_time;
  vec3 u_dotColor;
  vec3 u_scanColor;
} scanner;

out vec2 v_dotUV;
out vec3 v_worldPos;
`,
  fs: /* glsl */ `
layout(std140) uniform scannerUniforms {
  float u_enabled;
  float u_dotDensity;
  float u_scanY;
  float u_scanLineWidth;
  float u_time;
  vec3 u_dotColor;
  vec3 u_scanColor;
} scanner;

in vec2 v_dotUV;
in vec3 v_worldPos;
`,
  uniformTypes: {
    u_enabled: 'f32',
    u_dotDensity: 'f32',
    u_scanY: 'f32',
    u_scanLineWidth: 'f32',
    u_time: 'f32',
    u_dotColor: 'vec3<f32>',
    u_scanColor: 'vec3<f32>',
  } as const,
};

// ─── Types ──────────────────────────────────────────────────────────────────

export type ScannerExtensionOptions = {
  /** Master toggle for the scanner effect */
  scannerEnabled?: boolean;
  /** Density of dot grid on surfaces (2–24, default: 12) */
  scannerDotDensity?: number;
  /** Base color of surface dots (hex #RRGGBB, default: '#436e84') */
  scannerDotColor?: string;
  /** Color of the scan line glow (hex #RRGGBB, default: '#00ccff') */
  scannerScanColor?: string;
  /** Speed of scan line oscillation (default: 0.7) */
  scannerSpeed?: number;
  /** Width of the scan line glow band (default: 2.0) */
  scannerLineWidth?: number;
};

// ─── Defaults ───────────────────────────────────────────────────────────────

const defaultProps = {
  scannerEnabled: { type: 'boolean', value: false },
  scannerDotDensity: { type: 'number', value: 12, min: 2, max: 24 },
  scannerDotColor: { type: 'string', value: '#436e84' },
  scannerScanColor: { type: 'string', value: '#00ccff' },
  scannerSpeed: { type: 'number', value: 0.7, min: 0.1, max: 3 },
  scannerLineWidth: { type: 'number', value: 2.0, min: 0.5, max: 10 },
};

// ─── Extension ──────────────────────────────────────────────────────────────

export class ScannerExtension extends LayerExtension<ScannerExtensionOptions> {
  static defaultProps = defaultProps;
  static extensionName = 'ScannerExtension';

  getShaders(): any {
    return {
      modules: [scannerModule],
      inject: {
        // Calculate surface-local UV coordinates from worldPosition + face normal.
        // Project worldPosition onto the dominant plane (roof → xz, walls → xy/zy)
        // so dot patterns align correctly on each face orientation.
        // Varyings (v_dotUV, v_worldPos) are declared in the module vs/fs above.
        'vs:DECKGL_FILTER_COLOR': `
          {
            vec3 n = normalize(geometry.normal);
            vec2 uv;
            if (abs(n.y) > 0.5) {
              uv = geometry.worldPosition.xz;
            } else if (abs(n.z) > 0.5) {
              uv = geometry.worldPosition.xy;
            } else {
              uv = geometry.worldPosition.zy;
            }
            v_dotUV = uv;
            v_worldPos = geometry.worldPosition;
          }
        `,
        // varyings (v_dotUV, v_worldPos) declared in module fs above
        'fs:DECKGL_FILTER_COLOR': `
          {
            if (scanner.u_enabled > 0.5) {
              // ── Dot pattern (anti-aliased circles on surface) ──────────────
              float density = scanner.u_dotDensity;
              vec2 scaledUV = v_dotUV * density;
              vec2 gridUV = fract(scaledUV) - 0.5;
              float distFromCenter = length(gridUV);
              float radius = 0.2;

              // Anti-alias: compute pixel footprint in texture space
              float pixelSizeUV = length(vec2(dFdx(v_dotUV.x), dFdy(v_dotUV.y)));
              float blur = max(pixelSizeUV * density * 0.8, 0.01);

              // Fade dots at distance to prevent moiré
              float pixelSizeWorld = pixelSizeUV / density;
              float fadeToAverage = smoothstep(0.15, 0.6, pixelSizeWorld * density);

              float dotPattern = smoothstep(radius + blur, radius - blur, distFromCenter);
              dotPattern = mix(dotPattern, 0.125, fadeToAverage);

              // Apply dots — subtle overlay to preserve original color
              vec3 dotCol = scanner.u_dotColor;
              color.rgb = mix(color.rgb, dotCol, dotPattern * 0.15);

              // ── Scan line glow (world-space Y sweep) ──────────────────────
              float distToScan = abs(v_worldPos.y - scanner.u_scanY);
              float scanGlow = smoothstep(scanner.u_scanLineWidth, 0.0, distToScan);
              color.rgb += scanner.u_scanColor * scanGlow * 0.12;
            }
          }
        `,
      },
    };
  }

  draw(this: any, _params: UpdateParameters<any>, _extension: ScannerExtension): void {
    const now = performance.now() / 1000;

    const enabled: boolean =
      this.props.scannerEnabled ?? (defaultProps.scannerEnabled.value as boolean);
    const dotDensity: number =
      this.props.scannerDotDensity ?? (defaultProps.scannerDotDensity.value as number);
    const dotColor: string =
      this.props.scannerDotColor ?? (defaultProps.scannerDotColor.value as string);
    const scanColor: string =
      this.props.scannerScanColor ?? (defaultProps.scannerScanColor.value as string);
    const speed: number =
      this.props.scannerSpeed ?? (defaultProps.scannerSpeed.value as number);
    const lineWidth: number =
      this.props.scannerLineWidth ?? (defaultProps.scannerLineWidth.value as number);

    // Animate scanY: oscillate between -10 and 50 world units
    const scanY = enabled ? (Math.sin(now * speed) * 30 + 20) : -999;

    const rgbDot = hexToRgb(dotColor).map(c => c / 255) as [number, number, number];
    const rgbScan = hexToRgb(scanColor).map(c => c / 255) as [number, number, number];

    const scannerProps = {
      scanner: {
        u_enabled: enabled ? 1 : 0,
        u_dotDensity: dotDensity,
        u_scanY: scanY,
        u_scanLineWidth: lineWidth,
        u_time: now,
        u_dotColor: rgbDot,
        u_scanColor: rgbScan,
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
