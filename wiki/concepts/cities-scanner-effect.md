---
title: Cities — Scanner Cyberpunk Effect
created: 2026-06-17
updated: 2026-06-17
type: concept
tags: [cities, scanner, effect, shader, glsl, deckgl, layer-extension]
sources:
  [
    packages/cities/src/Presentation/Effects/scannerBuildingExtension.ts,
    packages/cities/src/Presentation/Hooks/useScanner.ts,
    packages/cities/src/Presentation/Hooks/useScannerTime.ts,
    packages/cities/src/Presentation/Components/DeckGLMap/DeckGLMap.tsx,
    packages/cities/src/Presentation/SceneGraph/sceneElementSchemas.ts,
  ]
---

# Cities — Scanner Cyberpunk Effect

> Procedural dot-grid texture on building surfaces + horizontal scanner sweep plane. Implemented as a deck.gl `LayerExtension` with custom GLSL vertex/fragment shader injection.

---

## Architecture Overview

```
useScannerTime (RAF loop) ──updates──▶ scanTimeRef (module-level ref)
                                            │
                                            ▼
DeckGLMap.tsx ──creates──▶ ScannerBuildingExtension
                                  │
                                  ├── getShaders() → injects scannerModule
                                  │     ├── VS: DECKGL_FILTER_GL_POSITION → scan_vPos, scan_vNormal, scan_vWorld
                                  │     └── FS: DECKGL_FILTER_COLOR → dot grid + scanner sweep
                                  │
                                  └── draw() → sets uniforms each frame
                                        ├── dotColor, scanColor, dotDensity, scanRangeMax
                                        ├── time (from scanTimeRef), enabled
                                        └── metersPerUnit (from viewport.distanceScales)

useScanner (hook) ──reads/writes──▶ sceneNode 'building-mesh' (scannerEnabled)

useScannerTime ──calls──▶ scanMapRef.triggerRepaint() (Mapbox repaint)
```

---

## ScannerBuildingExtension (259 lines)

A `LayerExtension` that injects custom GLSL into the GeoJsonLayer/SolidPolygonLayer rendering pipeline.

### CRITICAL: When scanner is active, the layer MUST disable its material and shadow pipelines:

```ts
new GeoJsonLayer({
  // ... other props
  extensions: [new ScannerBuildingExtension()],
  shadowEnabled: false,            // ← REQUIRED: conflicts with shadow pipeline
  material: {                      // ← REQUIRED: neutralizes deck.gl's PBR
    ambient: 1,                    //   so scanner shader has full control
    diffuse: 0,
    shininess: 0,
  },
})
```

Without this, the scanner effect fights with deck.gl's built-in lighting/shadow computations on the same fragments.

### Shader Module: `scanner`

#### Vertex Shader — Varyings

```glsl
layout(std140) uniform scannerUniforms {
  vec4  dotColor;      // rgb + dotOpacity in w
  vec4  scanColor;     // rgb + scanSpeed in w
  float dotDensity;
  float scanRangeMax;  // meters
  float time;
  float enabled;
  float metersPerUnit; // 1 / commonUnitsPerMeter.z
  float _pad0, _pad1, _pad2;  // std140 alignment
} scanner;

out vec3 scan_vPos;     // absolute common-space position (world-fixed)
out vec3 scan_vNormal;   // geometry normal
out vec3 scan_vWorld;    // geometry.worldPosition (lon/lat/elev)
```

#### VS Injection (`vs:DECKGL_FILTER_COLOR`)

```glsl
// Reconstruct absolute common-space position by adding back the
// coordinateOrigin that WEB_MERCATOR_AUTO_OFFSET subtracted.
// This makes scan_vPos world-fixed regardless of camera pan/zoom.
scan_vPos    = geometry.position.xyz + project.coordinateOrigin;
scan_vNormal = geometry.normal;
scan_vWorld  = geometry.worldPosition;
```

#### Fragment Shader — Dot Grid

The dot grid uses world-fixed coordinates so dots stay stable when the camera moves:

```glsl
// Convert to metres
vec3 scan_posM = scan_vPos * scanner.metersPerUnit;

// Face-normal UV selection (world-fixed metres)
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
```

**Dot grid algorithm:**

```glsl
const float GRID_PITCH = 0.5;  // 1/meters between dot centres
vec2  scaledUV       = surfaceUV * GRID_PITCH;
vec2  gridUV         = fract(scaledUV) - 0.5;
float dotRadius      = scanner.dotDensity / 48.0;
float pixelFootprint = max(length(dFdx(scaledUV)), length(dFdy(scaledUV)));
float blur           = max(pixelFootprint * 0.8, 0.01);
float dotPat         = smoothstep(dotRadius + blur, dotRadius - blur, length(gridUV));
// Fade to average fill when pixel covers multiple cells
dotPat = mix(dotPat, dotRadius * dotRadius * 4.0, smoothstep(0.15, 0.6, pixelFootprint));
```

Key details:
- **GRID_PITCH = 0.5** → 1 dot every 2 metres (world-fixed)
- **dotDensity** (2-24) controls dot radius as fraction of cell: `radius = dotDensity/48.0`
  - slider min(2) = tiny points
  - slider max(24) = large circles ~half cell
- **Anti-aliased** via `dFdx`/`dFdy` pixel footprint + smoothstep
- **Pixel-density fade**: when zoomed far out and pixel covers multiple grid cells, fades to average fill to avoid moiré

#### Fragment Shader — Scanner Sweep

```glsl
// Sweep from ground (0) to scanRangeMax over 4s, pause 2s at top
float scanSpeed = scanner.scanColor.w;
float cycle     = mod(scanner.time * scanSpeed, 6.0);
float scanZ     = (cycle < 4.0)
  ? (scanner.scanRangeMax * cycle * 0.25)
  : 1.0e9;       // pause: push scan plane far above buildings
float scanEnv   = smoothstep(0.0, 0.5, cycle) * smoothstep(4.0, 3.5, cycle);
float dScan     = abs(scan_posM.z - scanZ);
```

Timing: 6 seconds total (4s sweep up + 2s pause at top)

#### Fragment Shader — Color Composition

```glsl
// Building base: very dark tint of dotColor
vec3 scan_buildingBase = scanner.dotColor.rgb * 0.12;
vec3 scan_dotLayer     = scanner.dotColor.rgb * dotPat * scanner.dotColor.w;
vec3 scan_matColor     = scan_buildingBase + scan_dotLayer;

// Scanner glow and core on top of material
float scan_core = smoothstep(0.15, 0.0, dScan);
float scan_glow = smoothstep(2.0,  0.0, dScan);
scan_matColor += scanner.scanColor.rgb * scan_core * 4.0 * scanEnv;
scan_matColor += scanner.scanColor.rgb * scan_glow * dotPat * 2.5 * scanEnv;

// Lambert lighting
vec3 scan_n    = length(scan_vNormal) > 0.001 ? normalize(scan_vNormal) : vec3(0.0, 0.0, 1.0);
vec3 scan_nYup = vec3(scan_n.x, scan_n.z, -scan_n.y); // Z-up → Y-up
vec3 scan_L    = normalize(vec3(0.8, 0.6, -0.4));
float scan_diff = max(dot(scan_nYup, scan_L), 0.0);

color.rgb = scan_matColor * scan_diff + scan_matColor * 0.3;
```

Note: Lambert light direction is FIXED (`vec3(0.8, 0.6, -0.4)` in Y-up), NOT tied to the scene's SunLight. This matches the reference implementation (`ejemplo.js`).

### draw() — Uniform Upload

Called every frame. Computes and uploads the std140 uniform block:

```ts
draw(this, _params, _extension): void {
  // Compute metersPerUnit from viewport
  const viewport = this.context?.viewport;
  const unitsPerMeter = viewport?.distanceScales?.unitsPerMeter?.[2] ?? 1.0;
  const metersPerUnit = unitsPerMeter > 1e-9 ? 1.0 / unitsPerMeter : 1.0;

  const scannerProps = {
    scanner: {
      dotColor: [dotColorRgb[0], dotColorRgb[1], dotColorRgb[2], dotOpacity],
      scanColor: [scanColorRgb[0], scanColorRgb[1], scanColorRgb[2], scanSpeed],
      dotDensity,
      scanRangeMax,
      time: scanTimeRef.current,       // ← updated by RAF loop
      enabled: enabled ? 1.0 : 0.0,
      metersPerUnit,
      _pad0: 0, _pad1: 0, _pad2: 0,    // std140 padding
    },
  };

  // Support both model-based and module-based uniform setting
  const models = this.getModels ? this.getModels() : [];
  if (models.length > 0) {
    for (const model of models) {
      model.shaderInputs?.setProps(scannerProps);
    }
  } else {
    this.setShaderModuleProps(scannerProps);
  }
}
```

---

## `scanTimeRef` — Module-Level Time Reference

```ts
export const scanTimeRef = { current: 0 };
```

A plain JS object (not React state) holding the current animation time in seconds. Written by `useScannerTime`'s RAF loop, read by the extension's `draw()`. This avoids:
- React re-renders on every frame
- Layer rebuilds when props change
- Shader recompilation

---

## `useScannerTime(enabled: boolean)`

Drives the time uniform via `requestAnimationFrame`. Key behaviors:

```ts
export const scanMapRef: { current: { triggerRepaint(): void } | null } = { current: null };

export function useScannerTime(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      scanTimeRef.current = 0;       // Reset on disable
      return;
    }
    if (!scanMapRef.current) {
      scanTimeRef.current = 0;       // No map wired yet
      return;
    }

    const startWall = performance.now() / 1000;
    let rafId: number;
    const tick = () => {
      if (!scanMapRef.current) {
        scanTimeRef.current = 0;
        return;
      }
      scanTimeRef.current = performance.now() / 1000 - startWall;
      scanMapRef.current.triggerRepaint();  // Force Mapbox + deck.gl re-render
      rafId = requestAnimationFrame(tick);
    };
    scanMapRef.current.triggerRepaint();    // Kick immediately
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      scanTimeRef.current = 0;
    };
  }, [enabled]);
}
```

Important details:
- **`scanMapRef`** is a separate shared ref set by `DeckGLMap.tsx` so the RAF loop can call `map.triggerRepaint()`. Without this, Mapbox won't re-render when the camera is idle.
- **Starts from 0** on each enable → sweep always starts from bottom
- **Cancels RAF on disable** and resets time to 0
- **`triggerRepaint()`** is called immediately on mount so the first frame draws without waiting for camera move

---

## `useScanner()`

Simple hook binding to citiesStore scene node:

```ts
export function useScanner() {
  const updateNodeProperty = useCitiesStore(s => s.updateNodeProperty);
  const node = useCitiesStore(s => s.sceneNodes.find(n => n.schemaType === 'building-mesh'));
  const enabled = (node?.values?.scannerEnabled as boolean) ?? false;

  const setEnabled = useCallback((value: boolean) => {
    if (!node) return;
    updateNodeProperty(node.id, 'scannerEnabled', value);
  }, [node, updateNodeProperty]);

  const toggle = useCallback(() => setEnabled(!enabled), [setEnabled, enabled]);
  return { enabled, setEnabled, toggle };
}
```

The `scannerEnabled` property lives on the `building-mesh` scene node, alongside other rendering properties like opacity, wireframe, etc.

---

## Integration in DeckGLMap.tsx

```tsx
// Set the map ref so useScannerTime can trigger repaints
if (map && !scanMapRef.current) {
  scanMapRef.current = map; // map has triggerRepaint()
}

// Activate scanner time loop
useScannerTime(scannerEnabled);

// Create the ScannerBuildingExtension instance
const scannerExt = useMemo(() => new ScannerBuildingExtension({
  enabled: scannerEnabled,
  dotColor, dotDensity, dotOpacity,
  scanColor, scanSpeed, scanRangeMax,
}), [scannerEnabled, dotColor, dotDensity, dotOpacity, scanColor, scanSpeed, scanRangeMax]);

// Apply to building layer
new GeoJsonLayer({
  // ...
  extensions: [scannerExt],
  shadowEnabled: !scannerEnabled,           // ← conditional: disable shadows when scanner active
  material: scannerEnabled
    ? { ambient: 1, diffuse: 0, shininess: 0 }  // ← neutralized
    : { ambient: 0.3, diffuse: 0.7, shininess: 0 }, // ← normal
  // ...
})
```

---

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| `enabled` | boolean | true | - | Toggle scanner on/off |
| `dotColor` | [number, number, number] | [0.26, 0.43, 0.52] | RGB 0-1 | Colour of dots (teal/steel) |
| `dotDensity` | number | 12.0 | 2-24 | Dot radius as fraction of cell: `radius = density/48.0` |
| `dotOpacity` | number | 0.4 | 0-1 | Opacity of the dot layer |
| `scanColor` | [number, number, number] | [0.0, 0.8, 1.0] | RGB 0-1 | Colour of scanner sweep (cyan) |
| `scanSpeed` | number | 0.7 | 0+ | Multiplier for sweep speed. Packed in `scanColor.w` |
| `scanRangeMax` | number | 50.0 | 0+ | Maximum building height in metres for sweep range |

### Uniform Packing (std140)

Because of std140 layout rules, some values are packed into vec4.w components:
- `dotColor.w` → `dotOpacity`
- `scanColor.w` → `scanSpeed`

This avoids alignment padding issues between vec3 and float fields.

---

## Troubleshooting

### Scanner dots don't appear

1. Check `shadowEnabled: false` on the GeoJsonLayer — shadow pass conflicts with scanner
2. Check `material: { ambient: 1, diffuse: 0 }` — material must be neutralized
3. Check `scanMapRef.current` is set (Mapbox map instance)
4. Check `useScannerTime(enabled)` is called with `enabled=true`

### Scanner not animating (static dots)

1. `useScannerTime` might not be running — check `enabled` prop
2. `map.triggerRepaint()` might not be available (wrong map ref)
3. `scanTimeRef.current` might not be updating — check RAF loop

### Scanner flickers or has artifacts

1. Check `metersPerUnit` is being computed correctly — `viewport.distanceScales.unitsPerMeter[2]` varies by zoom level
2. Dot grid uses world-fixed coordinates — if `coordinateOrigin` is incorrectly reconstructed, dots shift with camera

### Scan plane not visible

1. `scanRangeMax` too low for the building heights
2. `scanEnv` fading out incorrectly — `smoothstep` thresholds assume 6-second cycle
3. The scan plane Z is computed in common-space metres, ensure `scan_posM.z` is unit-compatible with `scanZ`

---

## Related

- [[cities-lighting-system]] — The shadow pipeline that scanner disables
- [[cities-deckgl-theatre]] — Overall architecture, where the building layer is configured
- [[cities-building-filters]] — Building filter system (separate visual overlay)
