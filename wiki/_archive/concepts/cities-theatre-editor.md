---
title: "[ARCHIVED] Cities — Theatre Editor & Scene Inspector"
created: 2026-04-29
updated: 2026-05-09
type: concept
tags: [cities, theatre, editor, debug, scene-inspector, dev-tools, archived]
sources: []
archived: true
superseded-by: cities-deckgl-theatre
---

# [ARCHIVED] Cities — Theatre Editor & Scene Inspector

> **This page has been archived.** The Three.js + Theatre.js scene editor has been fully removed from the codebase.
> The current implementation uses **Deck.gl v9 + MapLibre GL** with a **CitiesTheatre panel 100% Mantine** (no Theatre.js runtime).
> See [[cities-deckgl-theatre]] for the current architecture.

---

## Original Content (kept for historical reference)

Dev-only visual editor for the 3D scene. Powered by Theatre.js v0.7. Activated via the **Editor** toggle in the Cities menu bar.

---

## How to activate

1. Open the Cities app in 3D mode
2. Click **Editor** toggle in the top menu bar → `showTheatreEditor = true` in `citiesStore`
3. The Theatre.js studio UI appears (floating, dockable)
4. A **Scene Inspector** pane also opens automatically as a Theatre pane

---

## Architecture

```
CitiesApp
└── MapCanvas3D
    ├── TheatreEditorProvider        (outside Canvas — controls studio show/hide + opens Scene Inspector pane)
    └── Canvas (R3F)
        └── TheatreEditorSheetProvider
            ├── SceneDebuggerScanner  (scans Three.js scene tree → sceneDebugStore)
            └── BoundingBoxHelper     (draws bounding box around selected object)
```

**TheatreEditorProvider** is a null-render component that:

- Initializes Theatre studio on first mount (`studio.initialize()`)
- Registers the `@theatre/r3f` extension and the `cities-scene-inspector` custom extension
- Calls `studio.createPane('cities-scene-inspector')` when editor activates → opens Scene Inspector
- Calls `studio.ui.restore()` / `studio.ui.hide()` based on `showTheatreEditor`

---

## Theatre Groups

All scene properties live in `theatreSchema.ts` as `THEATRE_GROUPS`. Each group becomes one Theatre.js sheet object. The 3D scene and Zustand store stay in sync bidirectionally.

| Group           | Keys                                                                                                                                                           |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lighting        | sunAngle, sunElevation, ambientIntensity, directionalIntensity                                                                                                 |
| Sky             | skyTurbidity, skyRayleigh, skyMieCoefficient, skyMieDirectionalG                                                                                               |
| Z Layers        | zGround, zParks, zSea, zRiver, zMinorRoads, zMajorRoads, zMainRoads, zBuildingsOffset                                                                          |
| Roads           | roadWidthMain, roadWidthMajor, roadWidthMinor                                                                                                                  |
| Materials       | buildingRoughness, buildingMetalness, seaRoughness, seaMetalness, parksRoughness, parksMetalness, riverRoughness, riverMetalness, roadRoughness, roadMetalness |
| Camera          | cameraFov, cameraNear, cameraFar, orbitMinDistance, orbitMaxDistance                                                                                           |
| Environment     | environmentPresetIndex                                                                                                                                         |
| Post-processing | fogDensity, fogColorR, fogColorG, fogColorB, toneMappingExposure, vignetteIntensity, vignetteOffset                                                            |
| Debug           | showBoundingBox, showWireframe                                                                                                                                 |

### Adding a new property

1. In `theatreSchema.ts`, add the key to the relevant group in `THEATRE_GROUPS`:
   ```ts
   MyGroup: {
     myProp: { min: 0, max: 10, defaultValue: 1, storeSetter: 'setMyProp' },
   }
   ```
2. Add the key to `TheatreValues` interface.
3. Add `myProp` to `citiesStore`: state field + setter + `DEFAULT_STATE` + `partialize`.
4. Use the value in the relevant 3D component (reads from `citiesStore`).
5. Add the key to `ALL_KEYS` in `theatreSchema.test.ts`.

> **Constraint:** Theatre.js v0.7 only has `types.number()`. Booleans must be stored as `number` (0 or 1) and compared with `>= 0.5`.

---

## Bidirectional Sync

**Theatre → Store:** `obj.onValuesChange(cb)` → calls `citiesStore` setters.

**Store → Theatre:** `useEffect` in `useTheatreValues` detects store changes via `useShallow`, then calls `studio.transaction(api => api.set(...))`.

**Loop prevention:** `isUpdatingFromTheatreRef` flag + `valuesAreEqual` (epsilon 0.001) to skip no-op syncs.

**Source of truth:** `citiesStore` (Zustand, persisted to localStorage). Theatre is a mirror.

---

## Scene Inspector Pane

The **Scene Inspector** is a Theatre.js custom pane — registered via `studio.extend()` in `getSheet()`:

```ts
studio.extend({
  id: 'cities-scene-inspector',
  panes: [{
    class: 'cities-scene-inspector',
    mount: ({ node }) => {
      const root = createRoot(node);
      root.render(<BBoxWireButtons /> + <HierarchyPanel /> + <PropertiesPanel />);
      return () => setTimeout(() => root.unmount(), 0);
    }
  }]
})
```

`studio.createPane('cities-scene-inspector')` is called once when `showTheatreEditor` becomes true. The pane is a floating dockable Theatre window, identical in behaviour to the `@theatre/r3f` snapshot pane.

### HierarchyPanel

Reads from `sceneDebugStore`. Displays the Three.js scene tree populated by `SceneDebuggerScanner`.

- `SceneDebuggerScanner` runs inside the R3F Canvas via `useFrame` / `useEffect`, traverses `scene.children` recursively, and writes to `sceneDebugStore` (runtime-only Zustand store).
- Clicking a node in `HierarchyPanel` sets `selectedObjectId` in `sceneDebugStore`.

### PropertiesPanel

Shows `position`, `rotation`, `scale`, `geometry`, `material` of the selected Three.js object.

### BoundingBoxHelper

R3F component inside the Canvas. Reads `selectedObjectId` from `sceneDebugStore` and `showBoundingBox` from `citiesStore`. Renders a `Box3Helper` around the selected object when `showBoundingBox >= 0.5`.

### BBox / Wireframe toggles

`showBoundingBox` and `showWireframe` live in `citiesStore` (not `sceneDebugStore`) because they are Theatre-synced via the **Debug** group. `SceneDebuggerScanner` applies wireframe to all scene meshes when `showWireframe >= 0.5`.

---

## Store split: citiesStore vs sceneDebugStore

| What                               | Store             | Why                                                              |
| ---------------------------------- | ----------------- | ---------------------------------------------------------------- |
| showBoundingBox, showWireframe     | `citiesStore`     | Theatre-synced, persisted                                        |
| All other scene properties         | `citiesStore`     | Theatre-synced, persisted                                        |
| sceneTree, selectedObjectId, stats | `sceneDebugStore` | Runtime only, changes every frame — not suitable for persistence |

`sceneDebugStore` is never persisted. It resets on every page load. `citiesStore` is persisted to `localStorage` with Zustand `persist` middleware.

---

## Files

| File                                     | Role                                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `TheatreEditor.tsx`                      | Entry point: `TheatreEditorProvider`, `TheatreEditorSheetProvider`, `useTheatreValues`, studio extension registration, `BBoxWireButtons` |
| `theatreSchema.ts`                       | `THEATRE_GROUPS`, `TheatreValues`, `generateGroupConfig`, `valuesAreEqual`, `getDefaultValues`                                           |
| `theatreSchema.test.ts`                  | Unit tests: property count, key order, default values, EPSILON comparison                                                                |
| `TheatrePropertiesPanel.tsx`             | Custom React panel (currently unused — all properties live in Theatre's native UI)                                                       |
| `SceneDebugger/SceneDebuggerScanner.tsx` | R3F component — populates sceneDebugStore from Three.js scene, applies wireframe                                                         |
| `SceneDebugger/BoundingBoxHelper.tsx`    | R3F component — draws Box3Helper around selected object                                                                                  |
| `SceneDebugger/SceneDebuggerPanel.tsx`   | `HierarchyPanel` + `PropertiesPanel` React components                                                                                    |
| `SceneDebugger/sceneDebugStore.ts`       | Zustand store: sceneTree, selectedObjectId, expandedIds, stats                                                                           |

---

## Testing

- `theatreSchema.test.ts` — pure unit tests (no DOM, no Theatre mock needed)
- `sceneDebugStore.test.ts` — tests sceneTree mutations and selection

Theatre, R3F, and `@theatre/r3f` are aliased to lightweight mocks in Vitest config so `TheatreEditor.tsx` can be imported in tests without localStorage or DOM side effects.

---

## Related

- [[cities-react-architecture]] — How Cities integrates with fde-desktop
- [[cities-cga-architecture]] — Procedural generation layer
- [[state-management]] — Zustand patterns used in citiesStore
