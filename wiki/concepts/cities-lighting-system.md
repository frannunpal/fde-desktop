---
title: Cities — Lighting & Shadow System
created: 2026-05-17
updated: 2026-05-17
type: concept
tags: [cities, lighting, suncalc, deckgl, shadows, settings]
sources:
  [
    packages/cities/src/Presentation/Components/DeckGLMap/DeckGLMap.tsx,
    packages/cities/src/Presentation/Effects/sunLightingExtension.ts,
    packages/cities/src/Presentation/SceneGraph/sceneElementSchemas.ts,
    packages/cities/src/Presentation/Components/CitiesTheatre/SettingsPanel.tsx,
    packages/cities/src/Application/UseCases/SunCalculationService.ts,
    packages/cities/src/Presentation/Utils/mapboxLighting.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
  ]
---

# Cities — Lighting & Shadow System

Rendering pipeline for 3D city lighting using **deck.gl built-in materials**, **SunCalc** astronomical calculations, and a **Scene Graph pipeline** for dynamic directional lighting.

![[cities-lighting-architecture.svg|697]]

> **Note**: The previous system used `SunLightingExtension` (custom GLSL vertex shader injection) for face-based directional shading. This was replaced with deck.gl's native `material` system + `LightingEffect` for stability and correctness. The extension is preserved in the codebase (`sunLightingExtension.ts`) but is no longer wired to any layer.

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
                    │              │               ▼
                    ▼              ▼         Mapbox terrain
             LightingEffect   DirectionalLight  (setLights)
             (AmbientLight)   (→ deck.gl)
```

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
| `lightDirection`       | SunCalc-derived | `ctx.getSunDirection()` negated              | Dynamic, follows time/location/date |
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

`getSunDirection(azimuth, elevation)` returns **FROM-scene-TO-sun** (points toward the sky, Y+).  
Deck.gl's `DirectionalLight` expects **FROM-light-TO-scene** (points toward the ground, Y−) and **negates it internally** in the shader.

Therefore the direction is **negated** in `directional-light.toDeckGlLights`:

```ts
const rawDir = ctx.getSunDirection?.();
const direction = rawDir
  ? [-rawDir[0], -rawDir[1], -rawDir[2]]
  : [node.values.directionX, node.values.directionY, node.values.directionZ];
```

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
| `DeckGLMap.tsx`            | 424   | Main 3D rendering, timeOfDay sync, material config                   |
| `SunCalculationService.ts` | 367   | SunCalc wrapper, position/direction/color helpers                    |
| `sceneElementSchemas.ts`   | 830   | Scene node schemas (ambient-light, directional-light, building-mesh) |
| `SettingsPanel.tsx`        | 400+  | About, Date/Time, Save/Load JSON                                     |
| `mapboxLighting.ts`        | 75    | Mapbox native light transitions                                      |
| `citiesStore.ts`           | 1017  | Zustand store with persist v5                                        |
| `sunLightingExtension.ts`  | 136   | Legacy GLSL extension (unused, preserved)                            |
| `shadowMapEffect.ts`       | 478   | Shadow mapping via FBO (separate pipeline)                           |

---

## Related

- [[cities-deckgl-theatre]] — Overall architecture
- [[cities-react-architecture]] — React integration
- [[state-management]] — Zustand patterns
