---
name: cities-theatre-threejs-reintegration
description: "Plan and patterns for reintegrating the CitiesTheatre panel with the Three.js R3F view. After the deck.gl→R3F migration, the Theatre panel needs to be rebuilt to properly control the Three.js scene via sceneNodes."
version: 1.0.0
tags: [cities, theatre, threejs, r3f, planning]
---

# CitiesTheatre → Three.js Reintegration

## Context

The CitiesTheatre panel was originally built for the deck.gl view. After migrating to R3F (Three.js), the Theatre `SceneOutliner` + `SceneElementProperties` still read/write `citiesStore.sceneNodes`, and `ThreeScene3D` reads the same store. However, many Three.js-specific properties are consumed through different code paths (JSX lights, useMemo configs) rather than directly from sceneNodes.

## Current State (2026-05-24)

### ✅ Already working (via shared store)
- `sceneNodes` are shared between both views
- `ThreeScene3D` reads sceneNodes reactively via `useCitiesStore(s => s.sceneNodes)`
- Lighting: `lightsConfig` reads `ambient-light` and `directional-light` nodes
- Scanner: `building-mesh` node controls scanner params
- Shadows: `shadow-settings` node controls mapSize, bias, enabled, pcfRadius (read via store inside `ShadowDirLight`/`DirectionalLightAdapter`)
- Fog: `fog` node → `SceneFog` component
- Tone mapping: `tone-mapping` node → canvas exposure
- Camera auto-rotate: `camera` node → `<OrbitControls autoRotate>`
- SceneNode lights: `point-light`, `sun-light` → `toThreeJsObjects` → `SceneObjectAdapter` → R3F

### ❌ Gaps / What's Missing

1. **Bridges only work for deck.gl**
   - `SceneElementProperties.handlePropertyChange` bridges camera/timing/fog/etc. to flat store setters (`setSunColor`, `setCamLat`, etc.)
   - For Three.js, the camera is controlled by OrbitControls, not by store values
   - Need Three.js-specific bridges or remove the dependency on flat store setters

2. **Camera → sceneNode sync is one-way (deck.gl only)**
   - In deck.gl: camera moves → camLat/camLon update → bridge → camera node updates
   - In Three.js: OrbitControls moves → no bridge → camera node stays stale
   - **Fix needed:** OrbitControls change event → bridge to camera node values

3. **Sun position from sceneNode vs day/night cycle**
   - `directional-light` sceneNode has `directionX/Y/Z` (manual override)
   - `sun-light` sceneNode positions via `getSunDirection()` (auto day/night)
   - Both active = duplicate directional lights
   - **Fix:** When `sun-light` is active, disable `lightsConfig.directional`

4. **Custom-geojson removed from R3F pipeline** (intentional — not needed)

5. **Camera-light removed from R3F pipeline** (didn't follow camera — needs proper R3F camera tracking)

6. **The `lightsConfig` double-reads sceneNodes**
   - Reads `ambient-light`/`directional-light` from sceneNodes for JSX lights
   - Also reads them through `buildThreeJsNonGeoObjects` → generates stubs with intensity 0
   - Not harmful but confusing. The JSX lights (via `lightsConfig`) are the REAL ones

7. **No Theatre controls for post-processing**
   - SSAO, Bloom, ContactShadows are hardcoded in SceneContent
   - Should be controllable from Theatre (like vignette/tone-mapping)
   - **Fix:** Add sceneNode schema(s) for SSAO, Bloom, ContactShadows

## Architecture Principles for Reintegration

### 1. ThreeScene3D reads sceneNodes → ThreeRenderer receives resolved props

This is already the pattern. Keep ThreeRenderer "dumb" — it receives resolved values from ThreeScene3D. Exceptions: `ShadowDirLight` and `DirectionalLightAdapter` read directly from store for shadow settings (avoids deep prop drilling).

### 2. Bridges should be view-agnostic where possible

The bridges in `SceneElementProperties` sync sceneNode values to flat store setters. These setters are consumed by:
- `useDayNightCycle` → sunAngle, sunElevation, sunColor, etc.
- `DeckGLMap` → camLat, camLon, etc. (deck.gl specific)

For Three.js, the flat store setters for camera are NOT consumed (no deck.gl camera to sync). Instead:
- Camera position should flow FROM OrbitControls TO camera sceneNode
- Sun position should flow FROM useDayNightCycle TO sun-light sceneNode (not the other way)

### 3. Avoid duplicate lights

- `directional-light` sceneNode → controls `lightsConfig.directional` (JSX `<directionalLight>`)
- `sun-light` sceneNode → creates DirectionalLight via `toThreeJsObjects`
- These conflict if both are active
- **Solution:** When `sun-light` is enabled, `lightsConfig.directional` should return undefined

### 4. Post-processing effects from Theatre

The following should be controllable from Theatre:
- SSAO: samples, radius, intensity
- Bloom: intensity, threshold, radius
- ContactShadows: opacity, blur, resolution

Could be done as:
- New sceneNode schemas for each (like `ssao`, `bloom`, `contact-shadows`)
- Or a single `post-processing` schema with all params

### 5. Camera tracking in R3F

For camera position to sync to sceneNode in Three.js:
```tsx
// In SceneContent, after OrbitControls mounts:
useFrame(state => {
  const cam = state.camera;
  // Convert camera position to lat/lon/zoom/pitch/bearing
  // Update the camera sceneNode in the store
});
```

This would require conversion from Three.js camera position ↔ geographic coordinates.

## Recommended Implementation Order

1. **Pre-work:** Understand all sceneNode → Three.js consumer mappings (table below)
2. **Remove duplicates:** `lightsConfig` → skip directional when `sun-light` active
3. **Add bridges for missing:** `sun-light` color/intensity → store setters
4. **Add camera tracking:** OrbitControls change → camera sceneNode update
5. **Add post-processing controls:** New schemas for SSAO/Bloom/ContactShadows
6. **Clean up:** Remove stale stub code, remove unused imports
7. **Tests:** Verify every sceneNode property change in Theatre affects the Three.js view

## SceneNode → Three.js Consumer Mapping

| SceneNode | Three.js Consumer | Code Path | Reactive? | Props |
|-----------|-------------------|-----------|-----------|-------|
| `ambient-light` | ThreeRenderer JSX | `lightsConfig` → `<ambientLight>` | ✅ | color, intensity, enabled |
| `directional-light` | ThreeRenderer JSX | `lightsConfig` → `<ShadowDirLight>` | ✅ | color, intensity, enabled |
| `sun-light` | SceneObjectAdapter → DirectionalLightAdapter | `buildThreeJsNonGeoObjects` → R3F | ✅ | color, intensity, castShadow, **pos from getSunDirection** |
| `point-light` | SceneObjectAdapter → R3F | `buildThreeJsNonGeoObjects` | ✅ | color, intensity, position, distance |
| `camera-light` | **REMOVED** | (was stub, didn't track camera) | ❌ | — |
| `building-mesh` | ThreeScene3D + MeshAdapter | scanner params, unselectedOpacity, material color/opacity | ✅ | scanner*, color, opacity, unselectedOpacity |
| `shadow-settings` | ShadowDirLight + DirectionalLightAdapter | `useCitiesStore` | ✅ | enabled, mapSize, bias, pcfRadius |
| `fog` | SceneFog | props from ThreeScene3D | ✅ | enabled, color, density |
| `tone-mapping` | Canvas `toneMappingExposure` | props from ThreeScene3D | ✅ | exposure |
| `camera` | `<OrbitControls autoRotate>` | props from ThreeScene3D | ✅ | autoRotate |
| `shadow-settings` | ContactShadows | SceneContent (hardcoded) | ❌ | opacity, blur, resolution should be controllable |
| `custom-geojson` | **REMOVED from R3F** | returns `[]` | — | — |

## Key Lessons Learned During R3F Migration

1. **Property drilling vs store reads:** For deep component trees (SceneContent → SceneObjectAdapter → DirectionalLightAdapter), reading directly from `useCitiesStore` avoids prop drilling. But be careful: store reads inside Canvas work because Zustand is context-free.

2. **Shadow map recreation:** Changing `shadow-mapSize` on `<directionalLight>` doesn't automatically resize the shadow map. Must call `light.shadow.map.dispose()` and set `light.shadow.map.needsUpdate = true`.

3. **Shadow camera tracking:** When sun moves, shadow camera doesn't follow automatically. Use `useFrame` to call `light.target.updateMatrixWorld()` and `shadow.camera.updateProjectionMatrix()` every frame.

4. **EffectComposer children type**: `<EffectComposer>` from `@react-three/postprocessing` expects children as React elements. Group scene objects in a `<group>` inside the composer.

5. **Duplicate directional lights from `lightsConfig` + `sun-light`**: Ensure both aren't active at the same time by checking for `sun-light` in `lightsConfig`.

6. **PCFSoftShadowMap deprecated**: In new three.js, use `shadows="basic"` on `<Canvas>` instead of `shadows` (which defaults to PCFSoftShadowMap).

7. **`e.eventObject` vs `e.intersections[0].object` in R3F events**: `eventObject` is the nearest ancestor with event handlers. `intersections[0].object` is the actual raycaster-hit geometry. Use `intersections` for correct hover/click targeting.
