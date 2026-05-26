---
title: Cities — Lighting & Shadow System
created: 2026-05-17
updated: 2026-05-26
type: concept
tags: [cities, lighting, suncalc, deckgl, shadows, settings, coordinates]
sources:
  [
    packages/cities/src/Presentation/Components/DeckGLMap/DeckGLMap.tsx,
    packages/cities/src/Presentation/Effects/sunLightingExtension.ts,
    packages/cities/src/Presentation/SceneGraph/sceneElementSchemas.ts,
    packages/cities/src/Presentation/Components/CitiesTheatre/SettingsPanel.tsx,
    packages/cities/src/Application/UseCases/SunCalculationService.ts,
    packages/cities/src/Presentation/Utils/mapboxLighting.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
    packages/cities/src/Presentation/SceneGraph/shadowModule.ts,
    packages/cities/src/Presentation/SceneGraph/ShadowMapEffect.ts,
    packages/cities/src/Presentation/SceneGraph/buildSceneGraphPipeline.ts,
  ]
---

# Cities — Lighting & Shadow System

Rendering pipeline for 3D city lighting using **deck.gl built-in materials**, **SunCalc** astronomical calculations, and a **Scene Graph pipeline** for dynamic directional lighting + **custom ShadowMapEffect** with PCSS.

![[cities-lighting-architecture.svg|697]]

> **Note**: The previous system used `SunLightingExtension` (custom GLSL vertex shader injection) for face-based directional shading. This was replaced with deck.gl's native `material` system + `LightingEffect` for stability and correctness. The extension is preserved in the codebase (`sunLightingExtension.ts`) but is no longer wired to any layer.

---

## Coordinate System — CRITICAL (2026-06-17)

Deck.gl uses **Z-up** common space: `[East=X, South=Y, Up=Z]`.
`SunCalculationService.getSunDirection()` returns **Y-up** (astronomical convention): `[East=X, Up=Y, North=Z]`.

**Without Y↔Z swap, the sun at noon appears below ground** — the shadow camera's Up component ends up in the South axis (Z≈-0.259 instead of Z≈+0.966).

**All consumers of `getSunDirection()` must swap Y↔Z:**

| Consumer | Where | Transform |
|---|---|---|
| `DirectionalLight.direction` | `sceneElementSchemas.ts:toDeckGlLights()` | `[-rawDir[0], -rawDir[2], -rawDir[1]]` |
| `ShadowMapEffect.lightDirection` | `buildSceneGraphPipeline.ts` | `[rawDir[0], rawDir[2], rawDir[1]]` (Z-up, scene→sun) |
| `ShadowMapEffect` initial fallback | `DeckGLMap.tsx:useRef` | `[0, 0, 1]` (Z-up "up") |

**Static** DirectionalLight values (schema defaults like `directionX: 0.5, directionY: -1`) are ALREADY in Z-up — no swap needed. Only the dynamic `getSunDirection()` path is affected.

**Verification (noon, az=180°, el=75°):**
```
getSunDirection(180°, 75°) = [0, 0.966, -0.259]      Y-up, scene→sun
↓ Y↔Z swap
DirectionalLight: [0, 0.259, -0.966]                  Z-up, light→scene
Shader negates: [0, -0.259, 0.966]                     Z-up, scene→light
dot(roof=[0,0,1], [0,-0.259,0.966]) = 0.966 > 0 → ROOF LIT ✅
```

See wiki: [[coordinate-system-audit-2026-06-17]] for full grimorio.

**Fixed in commit `d1bdbd9`** (2026-06-17) — 6 files, 70 insertions, 24 deletions.

---

## Data Flow

```
SettingsPanel                    SunCalc
   │                               │
   ├── timeOfDay ──────────────────┤
   ├── simulationDate ─────────────┤
   └── geoCoordinates (read-only)  │
                                   │
                          getSunAnglesFromTimeOfDayAndCoords()
                                   │
                                   ▼
                            Cities Store
                         (sunAngle, sunElevation)
                                   │
                    ┌──────────────┼──────────────┐
                    ▼              ▼              ▼
             DeckGLMap.tsx   sceneCtx        mapboxSetLights()
                    │         (getSunDirection)    │
                    │         (Y-up → Z-up         │
                    │          at consumption)      ▼
                    ▼              ▼          Mapbox terrain
             LightingEffect   DirectionalLight  (setLights)
             (AmbientLight)   (→ deck.gl)
                    │              │
                    ▼              ▼
           ShadowMapEffect   SunLightingExtension
           (custom Effect,   (NOT wired — preserved)
            FBO + PCSS)
```

---

## Shadow System (Custom ShadowMapEffect)

Replaces deck.gl's buggy built-in `_shadow: true` (incompatible with GeoJsonLayer/SolidPolygonLayer, issue #6924/#1937). Uses a custom `Effect` + `LayersPass` subclass:

### Pipeline

1. **ShadowMapEffect.preRender()** — computes light-space VP matrix from viewport + sun direction (Z-up), renders all shadow-casting layers to offscreen depth32float FBO
2. **shadowModule.ts** — custom GLSL shader module registered via `_addDefaultShaderModule()`:
   - Out-of-frustum UV guard (no black wedges on camera rotation)
   - RGBA depth packing/unpacking (8-bit per channel, 32-bit total):
     ```glsl
     // Pack float depth into RGBA (4×8-bit channels for 32-bit precision)
     vec4 packDepth(float depth) {
       const vec4 bitShift = vec4(1.0, 255.0, 65025.0, 16581375.0);
       const vec4 bitMask  = vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
       vec4 packed = fract(depth * bitShift);
       packed -= packed.xxyz * bitMask;
       return packed;
     }
     float unpackDepth(vec4 packed) {
       const vec4 bitShift = vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0);
       return dot(packed, bitShift);
     }
     ```
   - Poisson disk PCF 16 samples with rotated kernel (anti-banding):
     ```glsl
     // Rotated Poisson disk samples — 16 samples, pre-rotated per pixel
     // using screen-space derivative to break banding patterns
     vec2 poissonDisk[16] = vec2[](
       vec2(-0.942016, -0.399062), vec2( 0.945586, -0.768907),
       vec2(-0.094184, -0.929388), vec2( 0.344959,  0.293877),
       vec2(-0.915885,  0.457714), vec2(-0.815442, -0.879124),
       vec2(-0.382775,  0.276768), vec2( 0.974843,  0.756483),
       vec2( 0.443233, -0.975115), vec2( 0.537429, -0.473734),
       vec2(-0.264969, -0.418930), vec2( 0.791975,  0.190901),
       vec2(-0.241888,  0.997065), vec2(-0.814099,  0.914376),
       vec2( 0.199841,  0.786413), vec2( 0.143831, -0.141008)
     );
     ```
   - Slope-scaled bias (shadow acne prevention): `bias = max(SHADOW_BIAS * (1.0 + slope), MIN_BIAS)`
   - PCSS blocker search + penumbra estimation (variable-radius filtering, see PCSS section)

### Shadow Map Settings (Schema Parameters)

Controlled via the `shadow-settings` scene node in `sceneElementSchemas.ts`:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `bias` | number | 0.005 | Depth bias for shadow acne. Slope-scaled |
| `mapSize` | number | 4096 | Shadow map resolution (width=height) |
| `pcfRadius` | number | 1 | PCF kernel base radius (texels, scaled by penumbra in PCSS) |
| `enabled` | boolean | true | Master shadow toggle |
| `lightSize` | number | 1.0 | Light size for penumbra estimation (PCSS) |
| `pcfSamples` | number | 16 | Poisson disk samples (fixed at 16, not yet configurable) |

### Architecture

```
ShadowMapEffect (Effect)
├── preRender()
│   ├── _buildLightVP()    ← light-space VP from viewport + Z-up sun direction
│   └── ShadowPass.render()
│       └── LayersPass subclass → offscreen FBO (depth32float)
├── getShaderModuleProps() ← passes FBO texture + matrices to cityshadow module
└── cleanup()

shadowModule (shader module)
├── VS: DECKGL_FILTER_GL_POSITION
│   └── gl_Position = lightVP × position_commonspace
├── FS: DECKGL_FILTER_COLOR
│   ├── drawShadowMap=true → pack gl_FragCoord.z → RGBA
│   └── useShadowMap=true  → PCSS (blocker search → penumbra → variable PCF)
```

### PCSS (Percentage-Closer Soft Shadows) — IN PROGRESS

Replaces fixed-radius PCF with geometry-aware variable filtering. The shadow module's fragment shader implements three sequential passes per fragment:

#### Step 1: Blocker Search — `cityshadow_findBlockerAvg()`

Searches within a disk of `PCF_SEARCH_RADIUS` (typically `lightSize / 2` in shadow-map texels) for occluders whose depth is closer to the light than the receiver:

```glsl
float cityshadow_findBlockerAvg(sampler2D shadowMap, vec2 uv, float z_recv) {
  float avgBlockerDepth = 0.0;
  int blockerCount = 0;
  for (int i = 0; i < BLOCKER_SEARCH_SAMPLES; i++) {
    vec2 offset = poissonDisk[i] * searchRadius;
    float depth = unpackDepth(texture2D(shadowMap, uv + offset));
    if (depth < z_recv) {  // occluder is closer to light
      avgBlockerDepth += depth;
      blockerCount++;
    }
  }
  return blockerCount > 0 ? avgBlockerDepth / float(blockerCount) : -1.0;
}
```

#### Step 2: Penumbra Estimation — `cityshadow_estimatePenumbra()`

Computes the variable filter radius from blocker distance:

```glsl
float cityshadow_estimatePenumbra(float z_recv, float z_blocker, float lightSize) {
  // (z_recv - z_blocker) / z_blocker × lightSize
  // Closer blockers → larger penumbra → softer shadows
  return (z_recv - z_blocker) / z_blocker * lightSize;
}
```

When no blocker is found (z_blocker < 0), falls back to a minimum penumbra radius of `0.5` texels.

#### Step 3: Variable PCF — `cityshadow_pcf()`

```glsl
float cityshadow_pcf(sampler2D shadowMap, vec2 uv, float z_recv, float radius) {
  float shadow = 0.0;
  for (int i = 0; i < PCF_SAMPLES; i++) {
    vec2 offset = poissonDisk[i] * radius;
    float depth = unpackDepth(texture2D(shadowMap, uv + offset));
    shadow += (depth < z_recv - SHADOW_BIAS) ? 0.0 : 1.0;
  }
  return shadow / float(PCF_SAMPLES);
}
```

#### Current Limitations

- **PCF_SAMPLES = 16** (Poisson disk). Increasing to 32+ would reduce banding but costs 2× fill rate
- **Out-of-frustum guard**: `gl_FragCoord.z` outside light frustum → full shadow (black), not lit (wrong). Fixed in shadowModule via UV bounds check
- **Slope-scaled bias**: `max(SHADOW_BIAS * (1.0 + slope), MIN_BIAS)` prevents shadow acne on steep slopes
- **PCSS search radius** is hardcoded as a fraction of light size — not yet exposed as a schema parameter

---

## Scanner Pipeline Conflict (CRITICAL)

The [[cities-scanner-effect]] (`ScannerBuildingExtension`) **cannot coexist** with the shadow pipeline. When the scanner is active:

- `shadowEnabled` must be `false` on the layer
- `material` must be neutralized: `{ ambient: 1, diffuse: 0, shininess: 0 }`

### Why

The scanner's `fs:DECKGL_FILTER_COLOR` injection directly manipulates `color.rgb` with its own Lambert lighting. If deck.gl's Phong shader also applies lighting (via `material`), the two computations fight on the same fragment:

| Pipeline | Effect on `color.rgb` | Conflict |
|----------|----------------------|----------|
| Scanner | Full replacement: `base + dots + glow + Lambert` | Overwrites Phong |
| Shadow | Multiplies by shadow factor after Phong | Scanner's Lambert is shadowed again |
| Phong (material) | Applies ambient+diffuse to surface color | Scanner neutralizes to `ambient:1` |

The shadow pass also renders geometry to an offscreen FBO. With the scanner's custom color logic, the depth values can be incorrect, leading to the scanner's colored fragments casting wrong shadows.

### Safe Deployment

```ts
const scannerActive = sceneNode?.values?.scannerEnabled;

const layer = new GeoJsonLayer({
  // ...
  shadowEnabled: !scannerActive,
  material: scannerActive
    ? { ambient: 1, diffuse: 0, shininess: 0 }  // ← scanner mode
    : { ambient: 0.3, diffuse: 0.7, shininess: 0 },  // ← normal mode
  extensions: scannerActive
    ? [new ScannerBuildingExtension(options)]
    : [new ShadowLayerExtension()],  // ← only when no scanner
});
```

This is wired automatically in `DeckGLMap.tsx` via the `building-mesh` scene node's `scannerEnabled` property.

---

## Lighting Formula

The final pixel color for buildings is computed by deck.gl's fragment shader:

```
finalColor = surfaceColor × (material.ambient × ambientIntensity
                            + material.diffuse × directionalIntensity × dot(normal, -lightDir))
```

### Parameters

| Parameter              | Default         | Schema Source                                | Description                         |
| ---------------------- | --------------- | -------------------------------------------- | ----------------------------------- |
| `material.ambient`     | `0.3`           | Hardcoded in `DeckGLMap.tsx`                 | Base brightness in shadows          |
| `material.diffuse`     | `0.7`           | Hardcoded in `DeckGLMap.tsx`                 | Directional face variation          |
| `ambientIntensity`     | `0.5`           | `sceneElementSchemas.ts` → ambient-light     | Light intensity from scene node     |
| `directionalIntensity` | `1.5`           | `sceneElementSchemas.ts` → directional-light | Sun light intensity from scene node |
| `lightDirection`       | SunCalc-derived | `ctx.getSunDirection()` → Y↔Z swapped        | Dynamic, follows time/location/date |
| `shadowBias`           | `0.005`         | `shadow-settings` → bias                     | Depth bias for shadow acne          |
| `shadowMapSize`        | `2048`          | `shadow-settings` → mapSize                  | Shadow map resolution               |
| `pcfRadius`            | `1`             | `shadow-settings` → pcfRadius                | PCF kernel base radius              |
| `getLineWidth`         | `2`             | Hardcoded                                    | Wireframe line thickness (pixels)   |
| `lineWidthUnits`       | `'pixels'`      | Hardcoded                                    | Wireframe unit mode                 |

### Result per face

| Face orientation    | `ndotl` | Final brightness             |
| ------------------- | ------- | ---------------------------- |
| Facing the sun      | 1.0     | **~100%** (clamped from 1.2) |
| 45° from sun        | 0.5     | **~68%**                     |
| Shadowed (opposite) | 0.0     | **15%**                      |

---

## Sun Position Calculation

Uses **SunCalc** (`npm: suncalc ^1.9.0`) for real astronomical sun position.

### Function Chain

```
SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(timeOfDay, coords, date?)
  │
  ├── Converts local timeOfDay → UTC using longitude offset
  ├── Creates UTC Date object for SunCalc
  │
  └── SunCalc.getPosition(date, lat, lon)
        │
        ├── altitude (radians → degrees) → **sunElevation**
        └── azimuth (radians → degrees, +180° normalization) → **sunAngle**
```

### Direction Convention

`getSunDirection(azimuth, elevation)` returns **FROM-scene-TO-sun** (points toward the sky) in **Y-up**: `[East, Up, North]`.  
Deck.gl common space is **Z-up**: `[East, South, Up]`.  
`DirectionalLight` expects **FROM-light-TO-scene** (negated again internally by the Phong shader).

**Conversion at consumption point (sceneElementSchemas.ts):**
```ts
const rawDir = ctx.getSunDirection?.();         // Y-up [0, 0.966, -0.259]
const direction = rawDir
  ? [-rawDir[0], -rawDir[2], -rawDir[1]]        // swap Y↔Z + negate → Z-up light→scene
  : [node.values.directionX,                    // static values already Z-up
     node.values.directionY,
     node.values.directionZ];
```

**See** [[#Coordinate System — CRITICAL (2026-06-17)]] for full audit.

---

## Wireframe System

### Controls

| Property         | Type    | Default   | Location                        |
| ---------------- | ------- | --------- | ------------------------------- |
| `wireframe`      | boolean | `false`   | Scene Outliner → Buildings node |
| `wireframeColor` | color   | `#4a4a55` | Scene group / Scene Outliner    |

### Behavior

```ts
getLineColor: () => {
  if (wireframe) {
    return [wfColor[0], wfColor[1], wfColor[2], 255]; // solid wireframeColor
  }
  return [tint[0], tint[1], tint[2], Math.round(255 * opacity)]; // normal fill
};
```

- `getLineColor` **must always be a function** (deck.gl 9.3.2 crashes if undefined/null)
- When `wireframe=false`, edges are not rendered
- `getLineWidth: 2` and `lineWidthUnits: 'pixels'` for visible line thickness

---

## Scene Graph Lights vs Flat Store

There are two parallel lighting systems:

| System          | Source                                          | Used by                                        | Editable via                   |
| --------------- | ----------------------------------------------- | ---------------------------------------------- | ------------------------------ |
| **Scene Graph** | `sceneNodes` (ambient-light, directional-light) | `buildSceneGraphPipeline()` → `LightingEffect` | Scene Outliner node properties |
| **Flat Store**  | `ambientIntensity`, `directionalIntensity`      | `mapboxSetLights()` (Mapbox native)            | SettingsPanel / TheatreSection |

The scene graph lights control **deck.gl rendering** (buildings, roads, parks).  
The flat store values control **Mapbox native rendering** (terrain, basemap).

---

## Mapbox Native Lighting

```tsx
mapboxSetLights(map, {
  sunAngle,
  sunElevation,
  enableShadows,
  ambientIntensity,
  directionalIntensity,
});
```

Uses `map.setLights()` with:

1. **Ambient light**: `intensity` smoothly transitions from `0.02` (night) to user value (day) using `smoothstep(0, 10, elevation)`
2. **Directional light**: `intensity` transitions from `0.08` (night moonlight) to user value (day)
3. **Shadows**: Enabled only when `sunElevation > 5°`
4. **Shadow intensity**: Fades from `0` to `0.6 × dayFactor` during twilight

### Night transition

| Elevation | Day factor | Ambient    | Directional | Shadows  |
| --------- | ---------- | ---------- | ----------- | -------- |
| `≤ 0°`    | 0.0        | 0.02       | 0.08        | disabled |
| `5°`      | 0.5        | 0.21       | 0.44        | disabled |
| `10°`     | 1.0        | user value | user value  | enabled  |

---

## SettingsPanel

Mini-app inside the Theatre ⚙️ button:

### Sections

| Section                | Content                                                        | Interaction                    |
| ---------------------- | -------------------------------------------------------------- | ------------------------------ |
| **About**              | Project description + FDE Desktop reference                    | Read-only                      |
| **Date & Time**        | Simulation date picker + Time of day slider + Location display | Direct store binding           |
| **Save Configuration** | Download current state as `.json` file                         | Blob + anchor download         |
| **Load Configuration** | File upload via FileInput + drag & drop zone                   | FileReader → `applySnapshot()` |

### Snapshot Format

```json
{
  "version": 1,
  "exportedAt": "2026-05-17T04:00:00.000Z",
  "seed": "default-city",
  "sceneNodes": [...],
  "sunAngle": 135,
  "sunElevation": 35,
  "timeOfDay": 9.5,
  "simulationDate": null,
  ...
}
```

The `applySnapshot()` function maps known keys to store setters (35+ fields).

---

## Default Values (from Obsidian Research)

| Parameter              | Old default  | New default                            | Research basis                      |
| ---------------------- | ------------ | -------------------------------------- | ----------------------------------- |
| `timeOfDay`            | 6 (sunrise)  | **9.5** (mid-morning)                  | ~35° elevation for balanced shadows |
| `sunAngle`             | 90° (East)   | **135°** (Southeast)                   | More dramatic face shading          |
| `sunElevation`         | 0° (horizon) | **35°**                                | Visible shadow casting              |
| `ambientIntensity`     | 0.6          | **0.2** (store) / **0.5** (scene node) | 0.05-0.2 research range             |
| `directionalIntensity` | 0.8          | **1.5**                                | 0.5-2.0 research range              |
| `shadowMapSize`        | 2048         | **4096**                               | High quality shadows                |
| `vignetteIntensity`    | 0.3          | **0.2**                                | Daytime subtle vignette             |
| `toneMappingExposure`  | 1.0          | **1.2**                                | ACES middleGrey                     |
| `fogColor`             | `#ffffff`    | **`#f0ece0`**                          | Warm morning tint                   |

---

## Key Files

| File                       | Lines | Purpose                                                              |
| -------------------------- | ----- | -------------------------------------------------------------------- |
| `DeckGLMap.tsx`            | 329   | Main 3D rendering, timeOfDay sync, material config, ShadowMapEffect creation, scanner wiring |
| `SunCalculationService.ts` | 401   | SunCalc wrapper, position/direction/color helpers (Y-up convention)  |
| `sceneElementSchemas.ts`   | 1476  | Scene node schemas with Y-up→Z-up swap + dynamic lighting            |
| `shadowModule.ts`          | 336   | Custom GLSL shadow shader: PCSS, Poisson disk, out-of-frustum guard, slope-scaled bias |
| `ShadowMapEffect.ts`       | 387   | Custom Effect: FBO depth32float, light VP, per-frame uniforms        |
| `shadowLayerExtension.ts`  | 56    | LayerExtension enabling shadow participation                         |
| `buildSceneGraphPipeline.ts` | 165  | Pure pipeline: wires shadow-settings → ShadowMapEffect               |
| `SettingsPanel.tsx`        | 400+  | About, Date/Time, Save/Load JSON                                     |
| `mapboxLighting.ts`        | 88    | Mapbox native light transitions                                      |
| `citiesStore.ts`           | 946   | Zustand store with persist v5                                        |
| `sunLightingExtension.ts`  | 136   | Legacy GLSL extension (unused, preserved)                            |
| `scannerBuildingExtension.ts` | 259 | Scanner cyberpunk effect: dot grid + sweep (DISABLES shadow pipeline) |
| `CitiesTheatre.tsx`        | 136   | Root panel layout (toolbar/hierarchy/properties)                     |
| `theatreSchema.ts`         | 387   | Schema Theatre + Geometry layers                                     |

---

## Troubleshooting

### Shadows not appearing

1. **`shadowEnabled` not set on layer** — each layer needs `shadowEnabled: true` (or `ShadowLayerExtension`)
2. **Sun elevation too low** — shadows only render when `sunElevation > 5°` (below that the `ShadowMapEffect` disables itself)
3. **Scanner active** — see [[#Scanner Pipeline Conflict (CRITICAL)]]
4. **Light size too small** — `lightSize < 0.1` makes PCSS penumbra effectively zero (hard shadows that may be invisible on low-res targets)
5. **Shadow map resolution** — `mapSize: 2048` may be too low for wide city views with tall buildings

### Shadow acne / Peter Panning

1. **Increase bias**: `shadow-settings.bias` in scene schema. Default 0.005. Try 0.01-0.02 for steep terrain
2. **Slope-scaled bias**: already implemented — `max(bias * (1.0 + slope), MIN_BIAS)`. If slope is extreme, bias may not scale enough
3. **Map size**: 4096 recommended. 2048 causes visible texel-scale artifacts on close-up views

### Black wedges on screen edges

**Out-of-frustum UV guard not working.** The shadow module checks `uv.x < 0 || uv.x > 1 || uv.y < 0 || uv.y > 1`. If this check is not reached (early return in shader), the fallback `0.0` (shadow) paints black. Check that the UV guard is applied BEFORE the PCF/PCSS sampling, not after.

### Buildings too dark / no directional variation

1. **Material diffuse too low**: `material.diffuse` should be ≥ 0.5 for visible face variation. At 0.3, all faces look the same brightness
2. **Ambient too high**: `ambientIntensity > 0.5` washes out directional shading. Research range: 0.05-0.2
3. **Directional intensity too low**: `directionalIntensity < 0.5` makes the sun contribution negligible. Research range: 0.8-2.0
4. **Normal vectors are zero**: check that `geometry.normal` is populated by SolidPolygonLayer. Normal interpolation requires flat shading (no smooth normals for extruded polygons)

### Night/day transition too abrupt

1. **Smoothstep range**: Mapbox `mapboxLighting.ts` uses `smoothstep(0, 10, elevation)` for day factor. The 0-10° window is only ~20 minutes of real time. Extend to `smoothstep(0, 20, elevation)` for longer twilight
2. **Ambient floor at night**: `0.02` for Mapbox, `×0.15` for deck.gl. Adjust via `ambientIntensity` night multiplier in `citiesStore`

### Sun position wrong at noon

**Y-up → Z-up swap missing.** See [[#Coordinate System — CRITICAL (2026-06-17)]]. All consumers of `getSunDirection()` must swap Y↔Z:

```ts
// Y-up → Z-up swap table
// Consumer                         Transform
// DirectionalLight.direction      [-rawDir[0], -rawDir[2], -rawDir[1]]
// ShadowMapEffect.lightDirection  [ rawDir[0],  rawDir[2],  rawDir[1]]
```

### GLSL compile errors from shadowModule

1. **`_addDefaultShaderModule` not called** — The shadow module must be registered in `ShadowMapEffect.setup()` before any shadow-casting layer renders
2. **Uniform block mismatch** — The `cityshadow` uniforms in the VS and FS must match `ShadowMapEffect`'s `getShaderModuleProps()` output exactly. Mismatch = shader link error
3. **Depth texture format** — The FBO must use `depth32float` (not `depth16` or `depth24`). RGBA packing assumes 32-bit float depth. With lower precision, `unpackDepth()` returns garbage

---

## Day/Night Cycle — Three.js Atmosphere Presets

> Source: `DayNightCycleService.ts` — 9 keyframe presets interpolated with `easeInOutCubic`.  
> Consumed by `useDayNightCycle` hook → Zustand flat fields → `ThreeScene3D` → `ThreeRenderer`.

### Fog calibration (linear `THREE.Fog`, near/far in world units)

The fog uses **linear** `THREE.Fog` (not `FogExp2`). `near` = distance where fog begins, `far` = fully opaque. The building shader uses manual GLSL `smoothstep(fogNear, fogFar, dist)` with `fog: false` on the `ShaderMaterial` to avoid Three.js overwriting custom uniforms.

**Rule of thumb**: night fog is ~5–8× shorter than midday but must still let the city be visible (150–1200m, not 30–250m).

| Phase | Hour | `fogNear` | `fogFar` | `fogColor` | Note |
|---|---|---|---|---|---|
| night | 0 | 150 | 1200 | `#080814` | Dark blue-black; city visible in distance |
| astronomical-dawn | 5 | 120 | 1000 | `#0a0a18` | Slightly lighter than night |
| blue-hour | 6 | 80 | 700 | `#0d1228` | Dawn transition, moody but open |
| golden-hour | 7 | 60 | 600 | `#ffbb77` | Warm haze, short but realistic |
| morning | 9 | 100 | 1500 | `#cce5ff` | Light blue sky haze |
| midday | 12 | 200 | 3000 | `#aaddff` | Clear day, longest visibility |
| afternoon | 17 | 100 | 1500 | `#dde8f5` | Same as morning |
| golden-hour-evening | 19 | 60 | 600 | `#ffaa66` | Warm evening haze |
| dusk | 20 | 100 | 900 | `#12082a` | Deep purple, city still readable |

### Key lighting params per phase

| Phase | `toneMappingExposure` | `bloomIntensity` | `vignetteIntensity` | `windowEmissiveIntensity` |
|---|---|---|---|---|
| night | 0.5 | 1.5 | 0.6 | 2.0 |
| astronomical-dawn | 0.55 | 1.0 | 0.6 | 1.8 |
| blue-hour | 0.85 | 0.6 | 0.5 | 1.4 |
| golden-hour | 0.95 | 0.4 | 0.35 | 0.4 |
| morning | 1.0 | 0.3 | 0.25 | 0.0 |
| midday | 1.0 | 0.2 | 0.2 | 0.0 |
| afternoon | 1.0 | 0.3 | 0.25 | 0.0 |
| golden-hour-evening | 0.95 | 0.5 | 0.35 | 0.5 |
| dusk | 0.85 | 1.0 | 0.5 | 1.2 |

### Architecture

```
DayNightCycleService.getAtmosphereParams(timeOfDay)
  └── interpolates between 9 ATMOSPHERE_PRESETS (easeInOutCubic)
        └── returns AtmosphereParams { fogColor, fogNear, fogFar, ... }

useDayNightCycle (rAF loop, ~800ms Theatre sync)
  └── ANIMATED_FIELDS → setFogNear, setFogFar, setFogColor, ...
        └── FIELD_TO_NODE → syncs sceneNode.values for Theatre display

ThreeScene3D
  └── reads fogNear/fogFar/fogColor from flat store (NOT sceneNodes)
        → fog useMemo → SceneFog → scene.fog = new THREE.Fog(...)
        └── also updates MergedBuildingMaterial uniforms directly
```

### Troubleshooting fog

**City invisible at night**: `fogFar` too short. Minimum recommended: `fogFar ≥ 800` for night, `≥ 500` for dusk. Values of 250–350m will obscure everything beyond 2–3 blocks.

**Fog not animating with time of day**: check that the field is in `ANIMATED_FIELDS` array and `FIELD_TO_NODE` in `useDayNightCycle.ts`. Both `fogNear` and `fogFar` must be present.

**Runtime crash `Cannot set properties of undefined (setting 'value')`**: Three.js tries to set `fogNear`/`fogFar` uniforms on a material that doesn't have them. Fix: set `fog: false` on the `ShaderMaterial` and handle fog manually in GLSL.

**Near/far sliders in Theatre panel have no effect**: the sceneNode values are the source of truth only when the flat store fields are null. If `useDayNightCycle` is running, it continuously overwrites the store. Pause the cycle or stop the rAF loop to manually test Theatre values.

---

## Related

- [[cities-deckgl-theatre]] — Overall architecture
- [[cities-react-architecture]] — React integration
- [[state-management]] — Zustand patterns
- [[coordinate-system-audit-2026-06-17]] — Full grimorio in Obsidian
