---
title: Cities — Deck.gl + CitiesTheatre Architecture
created: 2026-05-07
updated: 2026-05-07
type: concept
tags: [cities, deckgl, maplibre, theatre, inspector, dev-tools, 3d]
sources: [packages/cities/src/Integration/CitiesApp.tsx, packages/cities/src/Presentation/Components/DeckGLMap/DeckGLMap.tsx, packages/cities/src/Presentation/Components/DeckGLMap/DeckGLScene3D.tsx, packages/cities/src/Infrastructure/Stores/citiesStore.ts, packages/cities/src/Presentation/Components/MapCanvas3D/theatreSchema.ts, packages/cities/src/Presentation/Components/CitiesTheatre/]
---

# Cities — Deck.gl + CitiesTheatre Architecture

Rendering 3D de ciudades con **Deck.gl v9 + MapLibre GL** y panel inspector **CitiesTheatre** 100% Mantine (sin Theatre.js runtime).

---

## Arquitectura de Vistas

```
CitiesApp
│
├── viewMode = '2d'          → MapCanvas (Canvas 2D)
├── viewMode = 'debug'       → DebugCanvas (Canvas 2D + tensors)
│
└── viewMode = '3d'          → Deck3DWrapper
      ├── DeckGLScene3D
      │     ├── useMapGeneration (generación + IndexedDB cache)
      │     └── ProgressOverlay
      │
      └── DeckGLMap
            ├── DeckGL (viewport, layers, effects)
            ├── Map (MapLibre GL — OpenFreeMap positron)
            ├── GeoJsonLayer (buildings — extruded 3D)
            ├── GeoJsonLayer (roads)
            ├── GeoJsonLayer (parks)
            ├── GeoJsonLayer (river)
            ├── GeoJsonLayer (seaPolygon)
            └── LightingEffect (SunLight + AmbientLight)
```

**Nota:** La arquitectura Three.js/Scene3D con `@theatre/r3f` sigue existiendo pero está en modo mantenimiento mínimo. Es la versión "legacy".

---

## Rendering 3D — DeckGLMap

### Paquetes

```
deck.gl@^9.x
├── @deck.gl/react          — DeckGL component
├── @deck.gl/layers         — GeoJsonLayer, etc.
├── @deck.gl/core           — SunLight, AmbientLight, LightingEffect, PostProcessEffect
├── @deck.gl/widgets        — _StatsWidget (FPS overlay)
└── @luma.gl/effects        — vignette (instalado pero no conectado)

react-map-gl@^7.1.7
maplibre-gl@^4.x
```

### Mapa Base

```
URL:  https://tiles.openfreemap.org/styles/positron
Tipo: OpenFreeMap — gratuito, sin CORS issues
Estilos disponibles: positron, bright, liberty, dark, fiord
```

### Layers (en orden de render)

| Layer | Tipo | Extruded | Pickable | Notas |
|-------|------|----------|----------|-------|
| River | GeoJsonLayer | No | No | Color [30, 120, 200] |
| Parks | GeoJsonLayer | No | Yes | Color [80, 160, 80] |
| Roads | GeoJsonLayer | No | No | 3 tipos: main/major/minor |
| SeaPolygon | GeoJsonLayer | No | No | Ciudad costera |
| Buildings | GeoJsonLayer | **Yes** | **Yes** | PBR material, height → elevation |

### Lighting

```tsx
// LightingEffect — DeckGLMap.tsx línea 194-233
const ambientLight = new AmbientLight({ color: [255, 255, 255], intensity: ambient });
const sunLight = new SunLight({ timestamp, intensity: sun });
const lightingEffect = new LightingEffect({ ambientLight, sunLight });
// vignette commented out (no conectado correctamente)
```

**Control desde store:**
- `sunAngle` (0-360°) + `sunElevation` (0-90°) → timestamp para SunLight
- `ambientIntensity` blend: noche = `×0.15`, día = `×0.5`
- `directionalIntensity`: noche = `0`, día = `×1.2`

### Fog (MapLibre)

```tsx
map.setFog({
  range: [fogNear, fogFar],
  color: 'rgba(200, 210, 230, 1)',
  'horizon-blend': Math.min(fogDensity * 0.1, 0.5),
});
```

### Tooltip

Tooltips solo para buildings con `buildingId` y `height`:

```tsx
getTooltip: ({ object }) => {
  const p = object.properties;
  if (!p?.buildingId || p.height === undefined) return null;
  return { html: `<strong>${p.buildingId}</strong>...`, style: {...} };
}
```

---

## CitiesTheatre — Panel Inspector

Panel tipo DevTools que controla todos los parámetros de la escena. **100% Mantine**, **0 dependencias de Theatre.js runtime**.

### Estructura de Archivos

```
CitiesTheatre/
├── CitiesTheatre.tsx          — raíz, layout 3-panel (toolbar/hierarchy/properties)
├── CitiesTheatreApp.tsx       — entry standalone (full-screen)
├── TheatreAppEntry.ts          — TheatreAppEntry factory
├── TheatreToolbar.tsx          — search + play/pause/reset
├── TheatreHierarchy.tsx        — lista de grupos (left panel, 180px)
├── TheatreProperties.tsx       — editores (right panel)
├── TheatreSection.tsx          — accordion por grupo (Slider + NumberInput)
├── GeometrySection.tsx        — opacity por capa
├── TheatreStatusBar.tsx        — status bar
├── useTheatreAnimation.ts     — stub (play/pause/reset — no hace nada real)
├── CitiesTheatre.module.css   — ~80 líneas残余样式
└── index.ts
```

### Jerarquía de Secciones

```
Theatre Groups (THEATRE_GROUPS)
├── Lighting       — sunAngle, sunElevation, ambient, directional, shadows
├── Sky           — turbidity, rayleigh, mieCoefficient, mieDirectionalG
├── Stars         — radius, depth, count, factor, saturation, speed, fade
├── Fog           — fogDensity, fogNear, fogFar
├── Post-processing — bloom, vignette, toneMapping, SMAA
├── Camera        — fov, near, far, orbit distances/polar angles
└── Debug         — BBox, wireframe, shadows toggles

Geometry Layers (GEOMETRY_LAYERS) [collapsible]
├── Buildings  — buildingsOpacity
├── Parks      — parksOpacity
├── Roads      — roadsOpacity
├── River      — riverOpacity
└── Sea        — seaOpacity
```

### Pattern de Lectura/Escritura del Store

```tsx
// Lectura — cast via unknown primero
const value = useCitiesStore(s => (s as unknown as Record<string, number>)[propKey]);

// Escritura — cast via unknown primero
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

El `theatreSchema.ts` define el schema completo pero usa types stub:

```tsx
// theatreSchema.ts — línea 1-8
// TODO: restore when @theatre/core is installed
// import { types } from '@theatre/core';
const types = {
  number: (v: number, _opts?: unknown) => v,
  boolean: (v: boolean) => v,
  rgba: (v: unknown) => v,
  stringLiteral: (v: string, _opts?: unknown) => v,
};
```

**Lo que existe:**
- ✅ Schema completo en `theatreSchema.ts` (THEATRE_GROUPS, GEOMETRY_LAYERS, TheatreValues)
- ✅ Componentes UI 100% Mantine
- ✅ Store conectado directamente (Zustand)
- ❌ `@theatre/core` no instalado
- ❌ Animación de keyframes no disponible

---

## Store — citiesStore.ts

**Zustand** con `persist` middleware (localStorage).

### Estado Persistido

- `seed`, `viewMode`, `colorSchemeId`
- `generationHistory` (max 20 entries, FIFO)
- `geoCoordinates` (derivados del seed)
- Todos los params de generación y rendering

### Params Derivados

Cuando el usuario modifica params de generación, el seed se re-deriva automáticamente:

```tsx
seed = paramsToSeed(roadsConfig, coastlineConfig, riverConfig, parksConfig, buildingsConfig)
// → "p-{hash36}"
```

---

## Lo que Funciona ✅

- Vista 3D con buildings 3D, roads, parks, river, coastline
- CitiesTheatre — panel inspector 100% Mantine
- Toggle Theatre ON/OFF como overlay sobre DeckGLMap
- IndexedDB cache para ciudades generadas
- Tooltip on hover en buildings
- Camera orbit/zoom/pan
- Lighting (SunLight + AmbientLight)
- Fog via MapLibre `setFog()`
- Opacity controls por capa (Buildings, Parks, Roads, River, Sea)
- Progress overlay durante generación
- Seed → coordenadas geográficas → mapa base
- View mode switching (2d/3d/debug)
- Generation history

---

## Lo que NO Funciona ❌

- **Bloom post-processing** — `PostProcessEffect` importado pero comentado; deck.gl no tiene bloom nativo
- **Vignette** — comentado (requiere `@luma.gl/effects` conectado)
- **Farolas/emissive windows** — solo existen en Scene3D (Three.js), no en DeckGLMap
- **Theatre.js runtime** — schema existe pero no hay `@theatre/core`
- **Animación de keyframes** — `useTheatreAnimation` es stub
- **Render state unification** — `useDayNightCycle` y `useTheatreRender` pueden no estar sincronizados

---

## Comparación: Scene3D vs DeckGLMap

| Característica | Scene3D (Three.js) | DeckGLMap (deck.gl) |
|---------------|-------------------|---------------------|
| Librería | Three.js + R3F | Deck.gl + MapLibre |
| Mapa base | Propio (Sky shader) | MapLibre GL |
| Teatro | @theatre/r3f (v0.7) | Mantine (sin Theatre.js) |
| Farolas | ✅ Sí | ❌ No |
| Post-processing | ✅ EffectComposer | ⚠️ Parcial |
| Bloom | ✅ Sí | ❌ No |
| Emissive windows | ✅ Sí | ❌ No |
| Mantenimiento | Mínimo (legacy) | Activo |
| Estado | Obsoleto | **Actual** |

---

## Archivos Clave

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `CitiesApp.tsx` | 172 | Composición principal, routing 2d/3d/debug |
| `DeckGLMap.tsx` | 521 | Rendering 3D deck.gl |
| `DeckGLScene3D.tsx` | 121 | Wrapper con generación/cache |
| `citiesStore.ts` | 1274 | Zustand store completo |
| `theatreSchema.ts` | 376 | Schema Theatre + Geometry layers |
| `CitiesTheatre.tsx` | 54 | Raíz del panel inspector |
| `TheatreSection.tsx` | 267 | Accordion con editores |
| `TheatreHierarchy.tsx` | 134 | Navegación de grupos |

---

## Related

- [[cities-theatre-editor]] — Three.js + Theatre.js (legacy)
- [[cities-react-architecture]] — Integración React del package
- [[cities-cga-architecture]] — CGA Shape Grammar para generación procedural
- [[state-management]] — Patrones Zustand usados en citiesStore
