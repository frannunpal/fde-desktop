# Wiring Theatre → three.js — Inventory + Plan

## STATUS: ✅ COMPLETED

All reverse sync bridges and ThreeScene3D/ThreeRenderer wiring implemented.
32 tests passing, typecheck clean, 0 regressions.

## 1. Reverse Sync Bridges (SceneElementProperties → flat store)

### Ya existen/ampliados:
- [x] fog → fogColor, fogDensity, fogNear, fogFar ✅ 
- [x] vignette → vignetteIntensity, vignetteOffset ✅ 
- [x] camera → camLat, camLon, camZoom, camPitch, camBearing ✅ 
- [x] time-controls → timeSpeed ✅ 
- [x] terrain → terrainExaggeration, terrainEnabled ✅ 
- [x] tone-mapping → toneMappingExposure, toneMappingContrast, toneMappingSaturation ✅ 
- [x] ambient-light.intensity → ambientIntensity ✅ 
- [x] directional-light.intensity/color → directionalIntensity/sunColor ✅
- [x] directional-light.castShadow ↔ shadow-settings.enabled ✅ 
- [x] terrain.enabled → setTerrainEnabled ✅ 
- [x] map-style.style → mapStyle ✅ 

## 2. three.js Implementation

### ThreeScene3D:
- [x] `useDayNightCycle()` llamada
- [x] `createDefaultScene()` si sceneNodes vacío
- [x] Leer building-mesh.color/opacity → actualizar materiales
- [x] Leer shadow-settings → shadowConfig prop
- [x] Leer fog → fog prop
- [x] Leer ambient-light.color → lightsConfig
- [x] Leer directional-light.directionX/Y/Z → lightsConfig
- [x] Leer tone-mapping → toneMapping prop
- [x] sceneBackground desde fog color

### ThreeRenderer:
- [x] Fog: FogExp2 scene.fog
- [x] ToneMapping: renderer.toneMappingExposure
- [x] ShadowConfig: dirLight shadow settings
- [x] sceneBackground prop

## 3. Tests
- [x] SceneElementProperties bridges (21 tests)
- [x] ThreeScene3D wiring (7 tests)
- [x] ThreeRenderer effects (4 tests)
- [x] Typecheck: 0 errors
- [x] 0 regresiones

## 4. Pendiente (no parte de este PR)
- [ ] Botón Scanner toggle en ThreeControls
- [ ] Feedback visual hover/selection
- [ ] Test runtime en navegador

