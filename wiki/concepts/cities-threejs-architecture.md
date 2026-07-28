---
title: Cities — Three.js (R3F) Architecture
created: 2026-07-25
updated: 2026-07-25
type: concept
tags: [cities, threejs, r3f, react-three-fiber, 3d, rendering, architecture]
sources:
  [
    packages/cities/src/Presentation/Components/ThreeMap/ThreeScene3D.tsx,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeRenderer.tsx,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeMap.tsx,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeControls.tsx,
    packages/cities/src/Presentation/SceneGraph/convertToThreeScene.ts,
    packages/cities/src/Presentation/SceneGraph/buildMergedBuildingGeometry.ts,
    packages/cities/src/Presentation/Effects/mergedBuildingMaterial.ts,
    packages/cities/src/Presentation/Effects/buildingScannerMaterial.ts,
    packages/cities/src/Infrastructure/Services/ProcessingQueue.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
    packages/cities/src/Infrastructure/Stores/citiesUIStore.ts,
  ]
---

# Cities — Three.js (R3F) Architecture

Rendering 3D de ciudades con **@react-three/fiber (R3F) + drei + postprocessing**, reemplazando el anterior sistema Deck.gl v9 + MapLibre GL.

> **Migración completada 2026-07-25.** El sistema anterior (deck.gl) está archivado en [[cities-deckgl-theatre]]. Esta página documenta la arquitectura actual.

---

## Stack

```
@react-three/fiber  → React renderer para Three.js (Canvas R3F)
@react-three/drei   → OrbitControls, Sky, Stats (componentes utilitarios)
@react-three/postprocessing → SSAO, Bloom (efectos post-proceso)
three               → THREE.js core (geometría, materiales, shaders)
zustand             → State management (citiesStore, citiesUIStore)
```

---

## Arquitectura de Vistas

```
CitiesApp (Integration/CitiesApp.tsx — 155 líneas)
│
├── viewMode = '2d'          → MapCanvas 2D (Zustand)
├── viewMode = '3d' / '3d-three'  → Three3DWrapper
│
└── viewMode = '3d-three'   → ThreeScene3D (775 líneas)
      ├── useMapGeneration → generación procedural (Web Worker + main thread fallback)
      ├── ProcessingQueue → cola secuencial async (cache-load + geometry-generate)
      ├── ProgressOverlay → loading overlay durante carga
      │
      └── ThreeMap (113 líneas) → SIEMPRE montado (Canvas R3F persistente)
            ├── ThreeRenderer (1557 líneas)
            │     ├── Canvas R3F (frameloop, shadows, camera)
            │     ├── ContextLostHandler → recuperación de pérdida WebGL
            │     ├── StoreInvalidator → Zustand → invalidate()
            │     ├── RendererSettings → tone mapping + shadow type
            │     ├── SceneFog → THREE.Fog reactivo desde store
            │     ├── CameraController → fly-to animation
            │     ├── ReactiveSky (Preetham sky via drei)
            │     ├── ReactiveAmbientLight / ReactiveHemisphereLight
            │     ├── ShadowDirLight → directional light con shadow camera sync
            │     ├── MergedBuildingMesh → geometría unificada + shader material
            │     ├── SceneObjectAdapter → dispatcher recursivo (group/mesh/light)
            │     ├── MeshAdapter → building meshes con hover/selection/scanner
            │     ├── ScannerMesh → scanner ShaderMaterial
            │     ├── RoadMesh → road markings ShaderMaterial
            │     ├── SsaoBloomPasses → SSAO + Bloom post-processing
            │     └── ControlsBridge → OrbitControls ↔ ref externo
            │
            └── ThreeControls → overlay UI (zoom buttons, stats, theatre)
```

---

## Pipeline de Renderizado

```
1. Generación completada → store.status = 'done', store.buildings = Building[]
                                    │
2. ThreeScene3D effect 13 (geometry-generate) se dispara
                                    │
3. ProcessingQueue.add('geometry-generate')
   │
   ├── convertToThreeScene(buildings, mapData)
   │     ├── buildMergedBuildingGeometry → 1 solo mesh (merged)
   │     │     ├── ExtrudeGeometry por building footprint
   │     │     ├── vertex attributes: color, buildingId, buildingHeight
   │     │     └── toNonIndexed() → mergeGeometries compatible
   │     ├── roadsToMesh → road ribbons con UVs
   │     ├── polygonToShapeMesh → parks/river/sea
   │     └── group.rotation.x = -PI/2 → XY→XZ ground plane
   │
   ├── Bake rotation en vértices
   ├── setSceneGroup(cityGroup) → isCityReady = true
   └── onProgress(100)
                                    │
4. sceneObjects = [groundPlane, ...sceneNonGeoObjects, sceneGroup]
                                    │
5. ThreeRenderer → SceneObjectAdapter → MergedBuildingMesh
   │
   ├── mergedBuildingMaterial (ShaderMaterial)
   │     ├── ComputeWindowPattern → ventanas procedurales
   │     ├── Scanner sweep + dot grid (uEnabled)
   │     ├── Selection dimming (uSelectedIds / uHoveredId)
   │     └── Sun direction, fog, camera position uniforms (imperative from store)
   │
   └── Efectos post-proceso: SSAO + Bloom
```

---

## ProcessingQueue — Sistema de Cola Secuencial

Singleton global que ejecuta tareas async una a una. Dos tareas principales:

| Tarea | Nombre | Efecto | Origen |
|-------|--------|--------|--------|
| `cache-load` | "Loading city from cache..." | Intenta cargar GLTF de IndexedDB | Effect 19 |
| `geometry-generate` | "Building city geometry..." | Construye geometría Three.js desde cero | Effect 13 |

### GLTF Cache Status

**Actualmente DESHABILITADO.** El cache-load detecta si hay `entry.gltfBuffer` en IndexedDB pero no lo carga — siempre deja que `geometry-generate` construya la geometría desde cero. Motivos:

1. El GLTF export no preserva `vertex attributes` (buildingId, buildingHeight) necesarios para selection/hover/scanner
2. Race condition con geometry-generate en el singleton ProcessingQueue
3. GLTF corruptos o vacíos causaban "todo blanco"

El GLTF cache write sigue funcionando (fire-and-forget) para uso futuro cuando se resuelvan estos issues.

---

## Canvas — Always Mounted

El Canvas R3F se monta **siempre** desde el inicio de la app. No se condiciona con `isCityReady`.

**Antes (deck.gl):** `{isCityReady && <ThreeMap />}` → Canvas se creaba/destruía → riesgo de WebGL context loss en cada generación.

**Ahora:** `<ThreeMap />` siempre en el DOM → WebGL context se crea UNA vez y vive toda la sesión. El `LoadingOverlay` de Mantine cubre visualmente el canvas hasta que la geometría está lista.

---

## Frameloop

`frameloop="always"` — antes era `"demand"` pero causaba **WebGL context loss** durante generación con Web Worker: los progress updates (30+ cambios de store en <1s) disparaban `StoreInvalidator` → `invalidate()` → ráfaga de renders → GPU sobrecargada → context loss.

Con `"always"`, el render loop es continuo y suave, evitando la sobrecarga por ráfagas.

---

## ContextLostHandler

Safety net: si aun así se pierde el contexto WebGL:

```tsx
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); // Permite que Three.js restaure
});
canvas.addEventListener('webglcontextrestored', () => {
  invalidate(); // Re-render con frameloop="demand"
});
```

---

## Luces Reactivas

Todas las luces leen el store imperativamente vía `useCitiesStore.subscribe()` para evitar re-renders en cada frame del ciclo día/noche:

| Componente | Tipo | Store fields |
|-----------|------|-------------|
| `ReactiveAmbientLight` | ambientLight | ambientColor, ambientIntensity, ambientBoostFactor |
| `ReactiveHemisphereLight` | hemisphereLight | hemiLightSkyColor, hemiLightGroundColor, hemiLightIntensity |
| `ShadowDirLight` | directionalLight + shadows | sunColor, directionalIntensity, sunAngle, sunElevation |
| `ReactiveSky` | Sky (drei Preetham) | sunAngle, sunElevation → sunPosition uniform |

---

## Merged Building Geometry

Un solo `BufferGeometry` para TODOS los edificios (en lugar de 2000+ draw calls individuales):

```
buildings[] → buildMergedBuildingGeometry()
  ├── Por cada building:
  │     ├── NaN guard → skip
  │     ├── createExtrudeGeometry(footprint, height)
  │     ├── vertex attributes: color (height-based), buildingId (index), buildingHeight
  │     ├── toNonIndexed() (requisito para mergeGeometries)
  │     └── push a geometries[]
  │
  └── mergeGeometries(geometries, false) → 1 BufferGeometry

Material: mergedBuildingMaterial (ShaderMaterial custom)
  ├── ComputeWindowPattern → ventanas procedurales (grid, floor bands, hash-based variation)
  ├── Scanner (uEnabled) → dot grid + sweep en fragment shader
  ├── Selection dimming → uSelectedIds / uHoveredId
  ├── Sun lighting → uSunDir, uSunColor, uAmbientStrength
  ├── Fog → fogColor, fogNear, fogFar
  ├── EnvMap reflection → windowReflectionIntensity, camera position
  └── Opacity → unselectedOpacity para selection context
```

---

## Scanner Effect

El scanner en Three.js usa `ShaderMaterial` (no LayerExtension como en deck.gl):

- **buildingScannerMaterial.ts** — ShaderMaterial con uniforms: uTime, uEnabled, uDotColor, uScanColor, uScanSpeed, uDotDensity, uDotOpacity, uBuildingHeight, uScanRangeMax, uOpacity
- **ScannerMesh** en ThreeRenderer — componente R3F que recibe el mesh, geometría, scannerParams, y maneja `useFrame` para uTime
- **mergedBuildingMaterial.ts** — integrado: uEnabled uniform activa el scanner dentro del shader principal de los edificios merged
- Sin conflicto con shadows: Three.js maneja nativamente `castShadow`/`receiveShadow`, el ShaderMaterial tiene `customDepthMaterial` para shadow pass

---

## Post-Processing

| Efecto | Paquete | Store fields |
|--------|---------|-------------|
| SSAO | `@react-three/postprocessing` | ssaoSamples, ssaoRings, ssaoRadius, ssaoIntensity, ssaoBias, ssaoLuminanceInfluence, ssaoColor |
| Bloom | `@react-three/postprocessing` | bloomLuminanceThreshold, bloomLuminanceSmoothing, bloomIntensityOverride, bloomRadius, bloomLevels, bloomMipmapBlur |

Ambos viven dentro de `<EffectComposer enableNormalPass>` en ThreeRenderer, aislados en `<SsaoBloomPasses />` para evitar re-renders de SceneContent durante el ciclo día/noche.

---

## Error Recovery

```
Geometry task falla
  → setGeometryError(msg)
  → geometryEnqueuedRef = false (permite reintentar)
  → UI muestra: "Failed to build city view" + botón Retry
  → Retry → callGenerate() → nueva generación completa
```

---

## Stores

### citiesStore (1314 líneas)

Zustand con `persist` middleware v9. Estado principal de la app Cities.

**Campos clave para Three.js:**
- `sceneNodes` — árbol de escena (no persistido en rAF)
- `buildings`, `mapData` — datos de generación (no persistidos)
- `sunAngle`, `sunElevation`, `sunColor` — animados por useDayNightCycle
- `ambientIntensity`, `directionalIntensity`, `ambientColor` — luces
- `fogEnabled`, `fogColor`, `fogDensity`, `fogNear`, `fogFar` — fog
- `skyTurbidity`, `skyRayleigh`, `skyMieCoefficient`, `skyMieDirectionalG` — sky
- `scannerEnabled`, `scanColor`, `scanSpeed`, `dotColor`, `dotDensity`, `dotOpacity` — scanner
- `ssao*`, `bloom*` — post-processing
- `threeFlyToTarget` — fly-to en Three.js
- `selectedPropertyGroup` — Theatre property browser

### citiesUIStore

Sin persist. Estado UI: `selectedBuildingId`, `hoveredBuildingId`.

---

## Key Files

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `ThreeScene3D.tsx` | 775 | Orquestador: generación, cola, readiness gate, error recovery |
| `ThreeRenderer.tsx` | 1557 | Canvas R3F + todos los componentes internos |
| `ThreeMap.tsx` | 113 | Container: ThreeRenderer + ThreeControls |
| `convertToThreeScene.ts` | 333 | Conversión MapGenerator → THREE.Group |
| `buildMergedBuildingGeometry.ts` | 262 | Merge de geometrías de edificios |
| `mergedBuildingMaterial.ts` | ~400 | ShaderMaterial: ventanas, scanner, selección, luces |
| `buildingScannerMaterial.ts` | ~150 | ShaderMaterial standalone del scanner |
| `ProcessingQueue.ts` | 160 | Cola secuencial singleton |
| `citiesStore.ts` | 1314 | Zustand store con persist |

---

## Lo que Funciona ✅

- Vista 3D con buildings, roads, parks, river, sea, coastline
- Canvas R3F siempre montado (WebGL context persistente)
- CitiesTheatre — panel inspector 100% Mantine
- Hover/selection con opacidad reactiva
- Scanner cyberpunk effect (shader)
- Camera orbit/zoom/pan + fly-to
- Lighting (ambient + directional + hemisphere + sky)
- Shadows (directional light + PCF)
- Fog (THREE.Fog reactivo)
- Sky atmosférico (Preetham via drei)
- SSAO + Bloom post-processing
- Ciclo día/noche con sun position astronómico
- Opacity controls por capa (Buildings, Roads, Parks, River, Sea)
- Building filters (categorical, numeric slider)
- Progress overlay durante generación
- Error recovery con botón Retry
- Web Worker generation con fallback main thread
- IndexedDB cache (solo write, load deshabilitado)

## Lo que NO Funciona ❌

- **GLTF cache load** — deshabilitado (vertex attributes no preservados, race condition)
- **Farolas/emissive windows nocturnas** — implementado en shader (uWindowEmissiveIntensity) pero con valores por defecto desactivados
- **Ventanas procedurales** — shader implementado, parámetros expuestos en Theatre
- **Multiple workers** — solo 1 worker para generación
- **Geocoder search** — era Mapbox, no migrado a Three.js

---

## Related

- [[cities-threejs-rendering]] — Sistema de coordenadas y geometría Three.js
- [[cities-threejs-scanner]] — Scanner cyberpunk effect (Three.js)
- [[cities-lighting-system]] — Sistema de luces, sombras y shaders (actualizado para R3F)
- [[cities-processing-queue]] — ProcessingQueue singleton
- [[cities-building-filters]] — Sistema de filtros de edificios
- [[sun-study-app]] — SunStudyApp (app independiente)
- [[worker]] — Web Worker architecture
