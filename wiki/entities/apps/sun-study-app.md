---
title: SunStudyApp
created: 2026-06-17
updated: 2026-06-17
type: entity
tags: [sunstudy, cities, app, mapbox, lighting]
sources:
  [
    packages/cities/src/Presentation/Components/SunStudyApp/SunStudyApp.tsx,
    packages/cities/src/Presentation/Components/SunStudyApp/SunStudyAppEntry.ts,
    packages/cities/src/Presentation/Components/SunStudyApp/SunStudyTimeControls.tsx,
    packages/cities/src/Infrastructure/Stores/sunStudyStore.ts,
    packages/cities/src/Presentation/Hooks/useSunDayNightCycle.ts,
    packages/cities/src/Presentation/Hooks/useSunMapControls.ts,
  ]
---

# SunStudyApp

> Independent app for real-time sun study and lighting simulation on a Mapbox basemap. Split from CitiesTheatre — has its own store, hooks, and components. No deck.gl 3D city rendering, only Mapbox native lighting.

---

## App Entry

Registered with ID `'sun-study'` and name `'Sun Study'`:

```ts
// SunStudyAppEntry.ts
export const SUN_STUDY_APP_ID = 'sun-study';

export const sunStudyAppEntry: AppEntry = {
  id: SUN_STUDY_APP_ID,
  name: 'Sun Study',
  icon: '☀️',
  defaultWidth: 1200,
  defaultHeight: 900,
  minWidth: 800,
  minHeight: 600,
};
```

To register in a desktop:

```ts
import { SunStudyApp } from '@fde-desktop/cities/Presentation/Components/SunStudyApp';
import type { AppRegistryEntry } from '@fde-desktop/fde-core';

const sunStudyRegistry: AppRegistryEntry = {
  loader: () => import('@fde-desktop/cities/Presentation/Components/SunStudyApp/SunStudyApp')
    .then(m => ({ default: m.SunStudyApp })),
  isLazy: true,
  appName: 'Sun Study',
  ...sunStudyAppEntry,
};
```

---

## Component Tree

```
SunStudyApp
├── useSunDayNightCycle()        ← drives store updates each frame
├── useDeckGlWidgets()           ← only StatsWidget (passive FPS)
├── useSunMapControls()          ← viewState, mapInstance, flyTo
│
├── <Map>                         ← react-map-gl Mapbox
│   ├── <DeckGLOverlay>           ← deck.gl overlay (StatsWidget)
│   ├── <GeocoderControl>         ← search locations
│   └── <MapControls>             ← React-based zoom +/−, reset north
│
├── <SunStudyTimeControls>        ← floating time/date/playback panel
└── setLights()                   ← useEffect: ambient + directional per frame
```

---

## Store: `sunStudyStore`

**Pure Zustand** — no persist middleware. Independent from `citiesStore`.

### State

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `sunAngle` | number | 0 | Sun azimuth in degrees |
| `sunElevation` | number | 45 | Sun elevation in degrees |
| `ambientIntensity` | number | 0.5 | Ambient light strength |
| `directionalIntensity` | number | 0.8 | Directional light strength |
| `shadowsEnabled` | boolean | true | Enable Mapbox shadow casting |
| `timeOfDay` | number | 180 | Minutes since midnight (0-1440) |
| `timeSpeed` | number | 1 | Simulation speed multiplier |
| `useRealTime` | boolean | false | Follow real clock time |
| `simulationDate` | string \| null | null | ISO date for simulation |
| `camLat`, `camLon` | number | 39.456, -0.352 | Camera position |
| `camZoom` | number | 16 | Camera zoom |
| `camPitch` | number | 45 | Camera pitch (degrees) |
| `camBearing` | number | 0 | Camera bearing (degrees) |
| `flyToTarget` | ViewState \| null | null | Queued flyTo destination |

### Setters

Factory-generated simple setters (`setSunAngle`, `setTimeOfDay`, etc.) plus two special:

- `setSimulationDate(date: string | null)`
- `setFlyToTarget(target: ViewState | null)`

```ts
export const useSunStudyStore = create<SunStudyStore>(set => ({
  ...DEFAULT_SUN_STUDY_STATE,
  setSimulationDate: simulationDate => set({ simulationDate }),
  setFlyToTarget: flyToTarget => set({ flyToTarget }),
  // Factory-generated for all numeric/boolean keys
  ...Object.fromEntries(NUMERIC_SETTER_KEYS.map(key => [
    `set${key.charAt(0).toUpperCase()}${key.slice(1)}`,
    (v: number) => set({ [key]: v }),
  ])),
  // ... same for BOOLEAN_SETTER_KEYS
}));
```

---

## Lighting System

Synced every frame via `useEffect`. Uses **Mapbox `map.setLights()`** API (not deck.gl LightingEffect).

### Light Configuration

```ts
map.setLights([
  {
    id: 'sun-study-ambient',
    type: 'ambient',
    properties: { intensity: isBelowHorizon ? 0.05 : clampedAmbient },
  },
  {
    id: 'sun-study-directional',
    type: 'directional',
    properties: {
      intensity: isBelowHorizon ? 0.05 : clampedDirectional,
      direction: [azimuthDeg, polarDeg],    // [azimuth, polar angle from zenith]
      'cast-shadows': shadowsEnabled && sunElevation > 5,
      'shadow-intensity': shadowIntensity,   // 0.6 above 5°, 0 below
    },
  },
]);
```

### Night Transition

| Condition | Ambient | Directional | Shadows |
|-----------|---------|-------------|---------|
| `sunElevation < 0` (night) | 0.05 | 0.05 | disabled |
| `sunElevation > 5` (day) | user value | user value | enabled, intensity 0.6 |
| Between 0-5° (twilight) | linear blend | linear blend | disabled |

### Mapbox Directions

Mapbox `directional` light uses `direction: [azimuthDeg, polarDeg]` where:
- `azimuthDeg` = sunAngle (0-360°)
- `polarDeg` = `90 - sunElevation` (clamped 0-90)

This differs from deck.gl's DirectionalLight which uses Cartesian XYZ in Z-up.

---

## Hooks

### `useSunDayNightCycle()`

Drives the sun position from `timeOfDay` + `simulationDate` using `SunCalculationService.getSunAnglesFromTimeOfDayAndCoords()`. Updates `sunAngle`, `sunElevation`, `ambientIntensity`, `directionalIntensity` in the store each frame. Also handles real-time mode (`useRealTime`) using the actual clock.

### `useSunMapControls(options)`

```ts
const { viewState, setViewState, mapLoaded, mapInstance, mapContainerRef, onLoad } =
  useSunMapControls({
    defaultCoords: { lat: 39.456, lon: -0.352 },
    initialZoom: 16,
    initialPitch: 45,
  });
```

Provides camera state, Mapbox map ref, and container ref for the `<Map>` component.

### `useDeckGlWidgets()`

Returns only the passive FPS `StatsWidget` from `@deck.gl/widgets`. No interactive widgets (incompatible with `MapboxOverlay`).

---

## Sub-components

### SunStudyTimeControls

Floating overlay panel (positioned absolute over the map) with:
- Time slider (0-1440 minutes, wraps at midnight)
- Date picker (for `simulationDate`)
- Playback controls: play/pause, speed multiplier
- Real-time toggle
- Current sun angle/elevation readout

### GeocoderControl

Implements `mapbox-gl-geocoder` via `useControl` for searching locations. Updates `camLat`/`camLon` on selection. Only renders when Mapbox token is available.

### MapControls

React-based map controls (not Mapbox GL native DOM buttons):
- Zoom +/− buttons
- Reset North button (resets bearing to 0)
- Implemented as Mantine `ActionIcon` components

### DeckGLOverlay

Minimal `MapboxOverlay` wrapper that holds deck.gl widgets (StatsWidget). Necessary because deck.gl widgets require a `Deck` instance and `MapboxOverlay` provides the interop.

---

## Dependencies

- `react-map-gl/mapbox` — Map component
- `@deck.gl/core` — StatsWidget via MapboxOverlay
- `@mapbox/mapbox-gl-geocoder` — search UI
- `VITE_MAPBOX_TOKEN` — env var for Mapbox access token

---

## Related

- [[cities-lighting-system]] — The full lighting/shadow system in CitiesTheatre (deck.gl LightingEffect + ShadowMapEffect)
- [[cities-deckgl-theatre]] — Overall Cities app architecture
- [[cities-building-filters]] — Building filter UI in the main Cities app
