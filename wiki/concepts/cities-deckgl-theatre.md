---
title: Cities — Deck.gl + CitiesTheatre Architecture
created: 2026-05-07
updated: 2026-06-17
type: concept
tags: [cities, deckgl, maplibre, inspector, dev-tools, 3d, hexagonal]
sources:
  [
    packages/cities/src/Integration/CitiesApp.tsx,
    packages/cities/src/Integration/CitiesAppMenuBar.tsx,
    packages/cities/src/Presentation/Components/DeckGLMap/DeckGLMap.tsx,
    packages/cities/src/Presentation/Components/DeckGLMap/DeckGLScene3D.tsx,
    packages/cities/src/Presentation/Components/CitiesTheatre/theatreSchema.ts,
    packages/cities/src/Presentation/Components/CitiesTheatre/CitiesTheatre.tsx,
    packages/cities/src/Presentation/Effects/index.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
    packages/cities/src/Infrastructure/Stores/citiesUIStore.ts,
  ]
---

# Cities — Deck.gl + CitiesTheatre Architecture

Rendering 3D de ciudades con **Deck.gl v9 + MapLibre GL** y panel inspector **CitiesTheatre** 100% Mantine (sin Theatre.js runtime).

---

## Package Architecture (Hexagonal)

The `@fde-desktop/cities` package follows hexagonal architecture:

```
packages/cities/src/
│
├── Domain/                         ← Core domain logic (no framework deps)
│   ├── Entities/                   Building, RegionalProfile, ColourScheme, Tensor
│   ├── Geometry/                   TensorField, Streamlines, PolygonFinder, Graph, GridStorage
│   └── ValueObjects/               SceneBounds, WorldCoordinate, Serialization
│
├── Application/                    ← Use cases + services
│   ├── Ports/                      IMapGenerator, ICityCache
│   ├── UseCases/                   MapGenerationService, SunCalculationService, AttributeGenerator
│   │                               SeededRandom, GeoCoordinates, RegionalStyleService
│   │                               RiverParks, SerializeMapData, SerializeTensorField
│   └── Services/                   SceneCoordinator, BuildingWindowService, DayNightCycleService
│
├── Infrastructure/                 ← Framework adapters
│   ├── Adapters/                   DomainController, CanvasRenderer, GeoJsonAdapter, GeometryFactory
│   │                               RoadRibbonBuilder, CanvasWrapper, DebugRenderer, applyBuildingFilters
│   │                               buildingFieldRegistry, IndexedDBCityCache
│   ├── Persistence/                sceneGraphDB
│   ├── Stores/                     citiesStore, citiesUIStore, sunStudyStore
│   └── Workers/                    MapGenerationWorkerProxy, mapGenerator.worker
│
├── Presentation/                   ← React UI
│   ├── Components/
│   │   ├── CitiesTheatre/          Inspector panel (SceneOutliner, SceneElementProperties, etc.)
│   │   ├── DeckGLMap/              DeckGL rendering (DeckGLMap, DeckGLScene3D, BuildingFilterControl, etc.)
│   │   ├── InfoSidebar/            CityInfoPanel, BuildingInfo, DayNightControls, etc.
│   │   ├── MapCanvas/              Canvas 2D map
│   │   ├── SunStudyApp/            Independent sun study app (see [[sun-study-app]])
│   │   └── ProgressOverlay/        Generation progress overlay
│   ├── Effects/                    sunLightingExtension, scannerBuildingExtension, shadowLayerExtension
│   ├── SceneGraph/                 sceneElementSchemas, buildSceneGraphPipeline, ShadowMapEffect, shadowModule
│   ├── Hooks/                      useMapGeneration, useCitiesInteractions, useScanner, useOrbitCamera, etc.
│   └── Utils/                      mapboxLighting, StatsControl, useMapboxControls, useMapControls
│
├── Shared/                         ← Shared utilities, types, constants
│   ├── Constants/                  zLevels, mapStyles, roadWidths, materialDefaults
│   ├── Types/                      scene3d.ts, viewState.ts
│   ├── Utils/                      colorUtils, mathUtils, stringUtils, triangulation
│   └── Testing/                    canvasMockUtils
│
└── index.ts                        ← Public API exports
```

---

## Arquitectura de Vistas

![Cities Architecture](../../assets/cities-architecture.svg)

```
CitiesApp (Integration/CitiesApp.tsx — 142 líneas)
│
├── viewMode = '2d'          → MapCanvas (Canvas 2D, 253 líneas)
├── viewMode = 'debug'       → DebugCanvas (Canvas 2D + tensors)
│
└── viewMode = '3d'          → Deck3DWrapper
      ├── DeckGLScene3D (196 líneas)
      │     ├── useMapGeneration (346 líneas — generación + IndexedDB cache)
      │     └── ProgressOverlay (73 líneas)
      │
      └── DeckGLMap (329 líneas)
            ├── DeckGL (viewport, layers, effects)
            ├── Map (MapLibre GL — OpenFreeMap positron)
            ├── GeoJsonLayer (buildings — extruded 3D)
            ├── GeoJsonLayer (roads)
            ├── GeoJsonLayer (parks)
            ├── GeoJsonLayer (river)
            ├── GeoJsonLayer (seaPolygon)
            ├── BuildingFilterControl (608 líneas) — Mapbox IControl filtraje
            ├── CssEffectsOverlay (30 líneas) — CSS tone mapping overlay
            ├── DeckGLOverlay (79 líneas) — MapboxOverlay para widgets deck.gl
            ├── DeckGlControls (173 líneas) — Zoom +/−, Reset North
            ├── BuildingTooltipControl (153 líneas) — Tooltips personalizados
            ├── GeocoderControl (72 líneas) — Mapbox geocoder search
            └── LightingEffect (SunLight + AmbientLight + ShadowMapEffect)
```

**Nota:** La arquitectura Three.js/Scene3D con `@theatre/r3f` ha sido **completamente removida**. El sistema actual es Deck.gl v9 + MapLibre GL 100%.

---

## Rendering 3D — DeckGLMap

### Paquetes

```
deck.gl@^9.3.2
├── @deck.gl/react          — DeckGL component
├── @deck.gl/layers         — GeoJsonLayer, SolidPolygonLayer
├── @deck.gl/core           — LightingEffect, LayerExtension base class
├── @deck.gl/extensions     — extension support
├── @deck.gl/geo-layers     — additional geospatial layers
├── @deck.gl/widgets        — StatsWidget (FPS overlay)
└── @luma.gl/{core,effects,engine,webgl} — GPU abstraction

react-map-gl@^8.0.0        (mapbox peer)
maplibre-gl@^4.x
mapbox-gl@^3.0.0            (para tokens Mapbox)
```

### Mapa Base

```
OpenFreeMap: https://tiles.openfreemap.org/styles/positron
Estilos: positron, bright, liberty, dark, fiord
Alternativa: Mapbox con VITE_MAPBOX_TOKEN para mapas con terreno 3D
```

### Layers (en orden de render)

| Layer | Tipo | Extruded | Pickable | Notas |
|-------|------|----------|----------|-------|
| River | GeoJsonLayer | No | No | Color [30, 120, 200] |
| Parks | GeoJsonLayer | No | Yes | Color [80, 160, 80] |
| Roads | GeoJsonLayer | No | No | 3 tipos: main/major/minor |
| SeaPolygon | GeoJsonLayer | No | No | Ciudad costera |
| Buildings | GeoJsonLayer | **Yes** | **Yes** | PBR material, height → elevation, shadows |

### Lighting

```tsx
// LightingEffect — deck.gl built-in
const ambientLight = new AmbientLight({ color: [255, 255, 255], intensity: ambient });
const sunLight = new SunLight({ timestamp, intensity: sun });
const lightingEffect = new LightingEffect({ ambientLight, sunLight });

// ShadowMapEffect — custom Effect (see [[cities-lighting-system]])
const shadowEffect = new ShadowMapEffect({
  shadowSettings: sceneNode?.values,
  viewport,
  getSunDirection: ctx.getSunDirection,
});
```

El **ShadowMapEffect** custom (387 líneas) reemplaza el built-in `_shadow: true` que es incompatible con GeoJsonLayer/SolidPolygonLayer (deck.gl issues #6924/#1937).

### Lighting Control desde Store

- `sunAngle` (0-360°) + `sunElevation` (0-90°) → SunLight via cálculo astronómico
- `ambientIntensity` blend: noche = `×0.15`, día = `0.5`
- `directionalIntensity`: noche = `0`, día = `1.5`

### Fog (MapLibre)

```tsx
map.setFog({
  range: [fogNear, fogFar],
  color: 'rgba(200, 210, 230, 1)',
  'horizon-blend': Math.min(fogDensity * 0.1, 0.5),
});
```

### Tooltip

Tooltips solo para buildings con `buildingId` y `height`. Renderizados via `BuildingTooltipControl` (153 líneas) como Mapbox IControl con createPortal.

---

## Effects System

`packages/cities/src/Presentation/Effects/index.ts` exports three effects:

| Effect | Lines | Type | Purpose |
|--------|-------|------|---------|
| `SunLightingExtension` | 135 | LayerExtension | Legacy face-based directional shading via GLSL vertex injection (NOT wired, preserved for reference) |
| `ScannerBuildingExtension` | 259 | LayerExtension | Cyberpunk scanner: dot grid + sweep (see [[cities-scanner-effect]]) |
| `ShadowLayerExtension` | 56 | LayerExtension | Enables shadow participation on GeoJsonLayer layers (sets `shadowEnabled: true`) |

---

## CitiesTheatre — Panel Inspector

Panel tipo DevTools que controla todos los parámetros de la escena. **100% Mantine**, **0 dependencias de Theatre.js runtime**.

### Estructura de Archivos

```
CitiesTheatre/
├── CitiesTheatre.tsx          (136) — raíz, layout con SceneOutliner + SceneElementProperties
├── CitiesTheatreApp.tsx       (24)  — entry standalone (full-screen)
├── TheatreAppEntry.ts         (25)  — TheatreAppEntry factory
├── TheatreToolbar.tsx         (175) — search + play/pause/reset
├── SceneOutliner.tsx          (652) — árbol jerárquico de grupos y escena (left panel)
├── SceneElementProperties.tsx (469) — editores de propiedades (right panel)
├── TheatreSection.tsx         (310) — accordion por grupo (Slider + NumberInput)
├── SettingsPanel.tsx          (430) — About, Date/Time, Save/Load JSON
├── TheatreStatusBar.tsx       (34)  — status bar
├── useTheatreAnimation.ts    (~20) — stub (play/pause/reset — no hace nada real)
├── CitiesTheatre.module.css  — estilos
└── index.ts
```

**Renames (vs documentación anterior):**
- `TheatreHierarchy.tsx` → `SceneOutliner.tsx`
- `TheatreProperties.tsx` → `SceneElementProperties.tsx`

### Jerarquía de Secciones

```
Theatre Groups (THEATRE_GROUPS)
├── Lighting       — sunAngle, sunElevation, ambient, directional, shadows
├── Sky            — turbidity, rayleigh, mieCoefficient, mieDirectionalG
├── Stars          — radius, depth, count, factor, saturation, speed, fade
├── Fog            — fogDensity, fogNear, fogFar
├── Post-processing — bloom, vignette, toneMapping, SMAA
├── Camera         — fov, near, far, orbit distances/polar angles
└── Debug          — BBox, wireframe, shadows toggles

Geometry Layers (GEOMETRY_LAYERS) [collapsible]
├── Buildings  — buildingsOpacity
├── Parks      — parksOpacity
├── Roads      — roadsOpacity
├── River      — riverOpacity
└── Sea        — seaOpacity

Shadow Settings (SHADOW_GROUPS) [collapsible, solo cuando shadowsEnabled]
├── Bias
├── Map Size (2048/4096/8192)
├── PCF Radius
├── Light Size
└── Enabled
```

### Pattern de Lectura/Escritura del Store

```tsx
// Lectura desde citiesStore — cast flexible
const value = useCitiesStore(s => (s as unknown as Record<string, number>)[propKey]);

// Escritura — mismo patrón
const setter = useCitiesStore.getState()[
  cfg.storeSetter as keyof ReturnType<typeof useCitiesStore.getState>
] as (v: number) => void;
```

### Gotchas de Mantine

- **`NumberInput`:** usa `decimalScale` (NO `precision`)
- **ScrollArea:** override CSS requerido:
  ```css
  .hierarchyScroll :global(.mantine-ScrollArea-viewport) > div {
    display: block !important;
  }
  ```
- **Icons:** siempre `useFiIconElement` de `@fde-desktop/fde-core` (NO `@tabler/icons-react`)

---

## Theatre.js — Estado

**⚠️ @theatre/core NO ESTÁ INSTALADO**

El `theatreSchema.ts` (387 líneas) define el schema completo pero usa types stub:

```tsx
// theatreSchema.ts — línea 1-8
// TODO: restore when @theatre/core is installed
const types = {
  number: (v: number, _opts?: unknown) => v,
  boolean: (v: boolean) => v,
  rgba: (v: unknown) => v,
  stringLiteral: (v: string, _opts?: unknown) => v,
};
```

**Lo que existe:**
- ✅ Schema completo en `theatreSchema.ts` (THEATRE_GROUPS, GEOMETRY_LAYERS, SHADOW_GROUPS, TheatreValues)
- ✅ Componentes UI 100% Mantine
- ✅ Store conectado directamente (Zustand)
- ❌ `@theatre/core` no instalado
- ❌ Animación de keyframes no disponible
- ❌ `useTheatreAnimation` es stub (no operativo)

---

## Stores

### citiesStore (946 líneas)

**Zustand** con `persist` middleware (localStorage). Estado principal de la app Cities.

**Estado Persistido:**
- `seed`, `viewMode`, `colorSchemeId`
- `generationHistory` (max 20 entries, FIFO)
- `geoCoordinates` (derivados del seed)
- `buildingFilters`, `selectedBuildingId`, `hoveredBuildingId`
- Todos los params de generación, rendering, cámara
- `sceneNodes` — árbol de escena serializable (incluye properties de cada nodo como opacity, scannerEnabled, shadow-settings, etc.)

**Acciones principales:**
- `setBuildingFilter` / `resetBuildingFilters` — gestión de filtros
- `selectBuilding` / `hoverBuilding` — selección de edificios
- `setFlyToTarget` — cámara animation target
- `updateNodeProperty` — actualiza propiedades de nodo de escena

### citiesUIStore (47 líneas)

**Zustand sin persist.** Estado UI que no debe triggerear rebuild de deck.gl:

```ts
interface CitiesUIState {
  filterPanelOpen: boolean;
  draftNumericFilters: Record<string, NumericFilterValue>;
  // toggleFilterPanel, setDraftNumericFilter, clearDraftNumericFilter, clearAllDraftFilters
}
```

Ver [[cities-building-filters]] para el patrón Draft/Commit de sliders numéricos.

### sunStudyStore (119 líneas)

Store independiente para [[sun-study-app]]. Sin persist. State: sunAngle, sunElevation, ambientIntensity, directionalIntensity, shadowsEnabled, timeOfDay, timeSpeed, useRealTime, simulationDate, camState, flyToTarget.

---

## Services

### SceneCoordinator (288 líneas)

Coordina el ciclo de vida de la escena 3D: inicialización, limpieza, transiciones entre viewModes. Gestiona el estado de carga y la comunicación entre stores y componentes de rendering.

### BuildingWindowService (177 líneas)

Servicio que vincula la selección de edificios con la apertura de ventanas de detalle. Maneja la creación/cierre de ventanas de información de edificios en el desktop (integración con `@fde-desktop/fde-core`).

### DayNightCycleService (302 líneas)

Maneja la transición día/noche en el store: interpola `ambientIntensity` y `directionalIntensity` según `sunElevation`, controla los thresholds para el blend de iluminación, gestiona la velocidad de simulación.

---

## Hooks (Presentation Layer)

### Generation & Scene
| Hook | Lines | Purpose |
|------|-------|---------|
| `useMapGeneration` | 346 | Web Worker generation + IndexedDB cache + fallback main thread |
| `useSceneCoordinator` | 191 | Scene lifecycle, layer creation/teardown |
| `useSceneData3D` | 213 | Convert city data to deck.gl layers |

### Interactions
| Hook | Lines | Purpose |
|------|-------|---------|
| `useCitiesInteractions` | 87 | Building click/hover/select with flyTo |
| `useCanvasInteraction` | 253 | Canvas 2D interaction (pan, zoom, select) |
| `useOrbitCamera` | 91 | Auto-rotation camera orbit on Mapbox map |
| `useCameraControls` | 174 | Camera animation, flyTo, limits |

### Day/Night
| Hook | Lines | Purpose |
|------|-------|---------|
| `useDayNightCycle` | 310 | Store-driven day/night transitions for deck.gl |
| `useSunDayNightCycle` | 118 | Sun position updates for [[sun-study-app]] |
| `useSunMapControls` | 172 | Mapbox camera controls for sun study |

### Scanner
| Hook | Lines | Purpose |
|------|-------|---------|
| `useScanner` | 22 | Bind scannerEnabled to scene node |
| `useScannerTime` | 51 | RAF loop driving scanTimeRef + triggerRepaint |

### Utilities
| Hook | Lines | Purpose |
|------|-------|---------|
| `useResizeObserver` | 67 | Rezise handling for canvas |
| `useWSADCameraMovement` | 0 | **STUB** — empty file (test exists) |

---

## InfoSidebar — City Info Panel

`InfoSidebar.tsx` (8 líneas — now delegates to CityInfoPanel) was refactored. The main component is now `CityInfoPanel.tsx` (351 líneas) which contains all sections:

```
InfoSidebar → delegates to CityInfoPanel
│
├── CityInfoPanel.tsx (351)
│   ├── BuildingsSection.tsx    — building type stats, filtered list
│   ├── ParksSection.tsx        — park area and distribution
│   ├── RoadsSection.tsx        — road network stats
│   ├── RoadParamsSection.tsx   — road generation parameters
│   ├── WaterSection.tsx        — river/sea coverage
│   ├── LocationControls.tsx    — latitude/longitude display
│   ├── SunControls.tsx         — sun angle/elevation override
│   ├── DayNightControls.tsx    — time of day slider + speed
│   ├── GenerationControls.tsx  — seed, regenerate, history
│   └── NeighborhoodList.tsx    — neighborhood breakdown
│
├── BuildingInfo.tsx (89)       — individual building detail panel
└── NumberField.tsx             — reusable number input
```

---

## Key Files

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `CitiesApp.tsx` | 142 | Composición principal, routing 2d/3d/debug |
| `CitiesAppMenuBar.tsx` | 193 | Menu bar con controles de generación y escena |
| `DeckGLMap.tsx` | 329 | Rendering 3D deck.gl + effects + scanner wiring |
| `DeckGLScene3D.tsx` | 196 | Wrapper con generación/cache + progreso |
| `citiesStore.ts` | 946 | Zustand store completo con persist |
| `citiesUIStore.ts` | 47 | UI state (sin persist) para filtros |
| `sceneElementSchemas.ts` | 1476 | Scene node schemas + lighting |
| `theatreSchema.ts` | 387 | Schema Theatre Groups + Geometry + Shadow |
| `CitiesTheatre.tsx` | 136 | Raíz del panel inspector |
| `SceneOutliner.tsx` | 652 | Árbol jerárquico de escena |
| `SceneElementProperties.tsx` | 469 | Editores de propiedades |
| `TheatreSection.tsx` | 310 | Accordion con editores |
| `CityInfoPanel.tsx` | 351 | Panel de información urbana |
| `BuildingFilterControl.tsx` | 608 | UI de filtros como Mapbox IControl |
| `DayNightCycleService.ts` | 302 | Transiciones día/noche |
| `SceneCoordinator.ts` | 288 | Coordinación de escena 3D |
| `SunCalculationService.ts` | 406 | Cálculos astronómicos SunCalc |

---

## Lo que Funciona ✅

- Vista 3D con buildings 3D, roads, parks, river, coastline
- CitiesTheatre — panel inspector 100% Mantine
- Toggle Theatre ON/OFF como overlay sobre DeckGLMap
- IndexedDB cache para ciudades generadas
- Tooltip on hover en buildings
- Camera orbit/zoom/pan + auto-orbit (`useOrbitCamera`)
- Lighting (SunLight + AmbientLight) con transiciones día/noche
- ShadowMapEffect custom con PCSS (16 samples Poisson disk)
- Fog via MapLibre `setFog()`
- Opacity controls por capa (Buildings, Parks, Roads, River, Sea)
- Building filters (categorical, numeric slider, text/IP search)
- Building selection con flyTo (click + filter list)
- Scanner cyberpunk effect (dot grid + sweep)
- CityInfoPanel con estadísticas y controles
- Progress overlay durante generación
- Web Worker generation (Comlink) con fallback main thread
- Seed → coordenadas geográficas → mapa base
- View mode switching (2d/3d/debug)
- Generation history (max 20)
- Save/Load snapshots (SettingsPanel → JSON)
- Desktop integration via menu bar

## Lo que NO Funciona ❌

- **Bloom post-processing** — `PostProcessEffect` importado pero comentado; deck.gl no tiene bloom nativo
- **Vignette** — comentado (requiere `@luma.gl/effects` conectado correctamente)
- **Farolas/emissive windows** — no implementados (pendiente)
- **Theatre.js runtime** — schema existe pero no hay `@theatre/core`
- **Animación de keyframes** — `useTheatreAnimation` es stub
- **Render state unification** — `useDayNightCycle` y el SceneGraph pipeline pueden no estar sincronizados
- **`useWSADCameraMovement`** — archivo vacío (stub), solo existe el test
- **PCSS search radius** — hardcoded, no expuesto como parámetro de schema
- **Multiple workers** — solo 1 worker para generación, sin pool
- **AbortController** — cancelación de generación no implementada

---

## Related

- [[cities-lighting-system]] — Sistema de luces, sombras y shaders (referencia completa)
- [[cities-scanner-effect]] — Scanner cyberpunk effect
- [[cities-building-filters]] — Sistema de filtros de edificios
- [[sun-study-app]] — SunStudyApp (app independiente)
- [[cities-react-architecture]] — [ARCHIVED] API CGA antigua
- [[cities-cga-architecture]] — [ARCHIVED] CGA Shape Grammar
- [[worker]] — Web Worker architecture
- [[idea]] — Cities: la premisa conceptual
- [[state-management]] — Patrones Zustand usados en citiesStore
