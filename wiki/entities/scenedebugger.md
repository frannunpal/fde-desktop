# SceneDebugger

> Needle Inspector-style devtools panel for the Cities 3D view. Activated by the "Editor" toggle (dev-only).

## Overview

The SceneDebugger is a two-column DOM overlay that combines scene hierarchy browsing with property inspection and Theatre.js scene property editing. It replaces both the old floating Theatre Studio UI and the standalone scene debug panel with a single unified tool.

**Activation:** `showTheatreEditor` switch in the menu bar (dev-only). There is no separate "Debug" switch — the Editor toggle controls everything.

## Layout

```
┌─────────────────────────────────────────────────────────┐
│  DevTools Panel — position: absolute, right: 0          │
│  Width: 660px (280px + 380px), z-index: 100             │
│                                                         │
│  ┌────────────────┬───────────────────────────────────┐ │
│  │  HIERARCHY     │  PROPERTIES                       │ │
│  │                │                                   │ │
│  │ 🔍 Search...   │  [no selection]                   │ │
│  │                │  → Theatre groups:                │ │
│  │ ▸ AmbientLight │    Lighting / Sky / Z Layers /    │ │
│  │ ▸ DirectLight  │    Roads / Materials / Camera /   │ │
│  │ ▾ Group        │    Environment / Post-processing  │ │
│  │   ▸ Mesh       │                                   │ │
│  │   ▸ Mesh       │  [object selected]                │ │
│  │ ▸ BoxHelper    │  → Transform (pos/rot/scale edit) │ │
│  │                │  → Material (color/rough/metal)   │ │
│  │ [BBox] [Wire]  │  → Info (type, UUID, visible)     │ │
│  │ FPS Tris Calls │                                   │ │
│  └────────────────┴───────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## Components

| Component | Location | Rendered In |
|---|---|---|
| `DevToolsPanel` | `TheatreEditor.tsx` | Outside Canvas |
| `HierarchyPanel` | `SceneDebugger/SceneDebuggerPanel.tsx` | Outside Canvas (inside DevToolsPanel) |
| `PropertiesPanel` | `SceneDebugger/SceneDebuggerPanel.tsx` | Outside Canvas (inside DevToolsPanel) |
| `TheatrePropertiesPanel` | `TheatreEditor.tsx` | Outside Canvas (inside DevToolsPanel) |
| `SceneDebuggerScanner` | `SceneDebugger/SceneDebuggerScanner.tsx` | **Inside Canvas** |
| `BoundingBoxHelper` | `SceneDebugger/BoundingBoxHelper.tsx` | **Inside Canvas** |

### HierarchyPanel

Left column (280px). Shows the Three.js scene tree populated by `SceneDebuggerScanner`.

Features:
- Search/filter nodes by name
- Expand/collapse tree nodes
- Click to select (highlights right column)
- Visibility toggle per node (eye icon)
- BBox / Wire toggles
- Stats footer: FPS (color-coded), triangle count, draw calls

### PropertiesPanel

Right column — shown when a scene node is selected.

Features:
- **Transform**: editable number inputs for position / rotation / scale per axis. Mutations are applied directly to the Three.js object via `window.__debugScene`.
- **Material**: color picker + range sliders for roughness, metalness, opacity. Applied via `obj.material` + `needsUpdate = true`.
- **Info**: visible flag, child count.

### TheatrePropertiesPanel

Right column — shown when **no** scene node is selected (default view).

Shows all 8 Theatre property groups as collapsible sections:
- Lighting, Sky, Z Layers, Roads, Materials, Camera, Environment, Post-processing

Each property has a synchronized `<input type="range">` + `<input type="number">`. Changes are written directly to the Zustand store via the setter defined in `theatreSchema.ts`. Theatre's bidirectional sync (`useTheatreValues`) keeps the Theatre timeline in sync.

### SceneDebuggerScanner

R3F component (inside Canvas). Runs a periodic scan (500ms) of `useThree().scene`, extracts the scene tree (UUIDs, names, types, transforms, material data), and writes to `sceneDebugStore`. Also injects `window.__debugScene = scene` for imperative mutations from DOM panels.

Tracks FPS via `useFrame` and draw stats via `gl.info.render`.

### BoundingBoxHelper

R3F component (inside Canvas). Renders a `BoxHelper` around the selected object when `showBoundingBox` is true in the store.

## Stores

### sceneDebugStore

`packages/cities/src/Presentation/Components/MapCanvas3D/SceneDebugger/sceneDebugStore.ts`

| State | Type | Description |
|---|---|---|
| `sceneTree` | `SceneTreeMap` | Map of UUID → `SceneTreeNode` |
| `rootNodeIds` | `string[]` | IDs of top-level nodes |
| `selectedObjectId` | `string \| null` | Currently selected node |
| `expandedNodeIds` | `Set<string>` | Expanded tree nodes |
| `searchQuery` | `string` | Current filter text |
| `showBoundingBox` | `boolean` | BBox helper visible |
| `showWireframe` | `boolean` | Wireframe mode |
| `stats` | `SceneStats` | FPS / triangles / draw calls |

### SceneTreeNode

```typescript
interface SceneTreeNode {
  id: string;           // Three.js UUID
  name: string;
  type: string;         // e.g. 'Mesh', 'Group', 'DirectionalLight'
  visible: boolean;
  childIds: string[];
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  material: MaterialData | null;
}
```

## citiesStore Integration

`showTheatreEditor: boolean` — single flag that controls the entire DevTools panel.

`showSceneDebugger` has been removed. The "Debug" switch in the menu bar has been removed. The "Editor" switch activates the full devtools (hierarchy + properties + Theatre sync).

## File Locations

| File | Purpose |
|---|---|
| `TheatreEditor.tsx` | `DevToolsPanel`, `TheatrePropertiesPanel`, providers |
| `SceneDebugger/SceneDebuggerPanel.tsx` | `HierarchyPanel`, `PropertiesPanel` |
| `SceneDebugger/SceneDebuggerScanner.tsx` | Scene tree scanner (Canvas) |
| `SceneDebugger/BoundingBoxHelper.tsx` | Bounding box visualizer (Canvas) |
| `SceneDebugger/sceneDebugStore.ts` | Zustand store for debug state |
| `SceneDebugger/sceneDebugStore.test.ts` | Unit tests |
| `SceneDebugger/index.ts` | Barrel re-exports via TheatreEditor |

## See Also

- [TheatreEditor concept](../concepts/TheatreEditor.md)
- [3D Rendering](../concepts/3d-rendering.md)
