# Cities — Architecture

> Arquitectura hexagonal del paquete `packages/cities`. Para el plan de implementación ver [`ACTION_PLAN.md`](../../packages/cities/ACTION_PLAN.md).

---

## Overview

Cities es un generador procedural de ciudades 2D/3D integrado en fde-desktop. Utiliza una arquitectura hexagonal (también conocida como "ports and adapters") para separar la lógica de dominio pura de los adaptadores de infraestructura y la presentación.

**Nota:** La generación se ejecuta en el **hilo principal** con chunking (yields) para mantener la UI responsiva. Ya no se usa Web Worker.

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRESENTATION                             │
│  React components (MapCanvas, MapCanvas3D, DebugCanvas,        │
│                   InfoSidebar, ProgressOverlay)                │
│  Hooks (useMapGeneration, useCanvasInteraction)                │
└─────────────────────────┬───────────────────────────────────────┘
                           │
┌─────────────────────────▼───────────────────────────────────────┐
│                      APPLICATION                                │
│  Services (MapGenerationService, SeededRandom,                 │
│            AttributeGenerator, RegionalStyleService, yield)     │
│  Interfaces (IMapGenerator, GenerationParams)                  │
└─────────────────────────┬───────────────────────────────────────┘
                           │
┌─────────────────────────▼───────────────────────────────────────┐
│                         DOMAIN                                  │
│  Entities (Tensor, Building, RegionalProfile, ColourScheme)    │
│  Geometry (TensorField, BasisField, Streamlines, Integrator,  │
│            Graph, PolygonFinder, WaterGenerator, GridStorage,  │
│            PolygonUtil)                                         │
│  ⚠️ Usa THREE.Vector2 directamente (no entidad propia)         │
└─────────────────────────────────────────────────────────────────┘
                           │
┌─────────────────────────▼───────────────────────────────────────┐
│                     INFRASTRUCTURE                              │
│  Adapters (DomainController, CanvasWrapper, CanvasRenderer,    │
│            DebugRenderer, BuildingMeshBuilder)                 │
│  Stores (citiesStore - Zustand con persist)                    │
│  Serialization (utils para Vector2 → plain objects)           │
└─────────────────────────────────────────────────────────────────┘
```

┌─────────────────────────────────────────────────────────────────┐
│ PRESENTATION │
│ React components (MapCanvas, MapCanvas3D, MapSidebar) │
│ Hooks (useMapGeneration) │
└─────────────────────────┬───────────────────────────────────────┘
│
┌─────────────────────────▼───────────────────────────────────────┐
│ APPLICATION │
│ Services (MapGenerationService, SeededRandom, │
│ AttributeGenerator) │
│ Interfaces (IMapGenerator, GenerationParams) │
└─────────────────────────┬───────────────────────────────────────┘
│
┌─────────────────────────▼───────────────────────────────────────┐
│ DOMAIN │
│ Entities (Vector2, Tensor, BuildingData, ColourScheme) │
│ Geometry (TensorField, Streamlines, Graph, PolygonFinder, │
│ WaterGenerator, GridStorage, Integrator) │
└─────────────────────────────────────────────────────────────────┘
│
┌─────────────────────────▼───────────────────────────────────────┐
│ INFRASTRUCTURE │
│ Adapters (DomainController, CanvasWrapper, MapRenderer, │
│ DragController, BuildingMeshBuilder) │
│ Workers (mapGenerator.worker) │
│ Stores (citiesStore - Zustand) │
└─────────────────────────────────────────────────────────────────┘

```

---

## Directory Structure

```

packages/cities/src/
├── domain/ # Pure logic, no external dependencies
│ ├── entities/
│ │ ├── Tensor.ts # Tensor for procedural generation
│ │ ├── Building.ts # Building entity + attributes
│ │ ├── ColourScheme.ts # Color themes for rendering
│ │ ├── RegionalProfile.ts # Regional style profiles
│ │ └── index.ts
│ ├── geometry/
│ │ ├── TensorField.ts # Procedural tensor field
│ │ ├── BasisField.ts # Grid and radial basis fields
│ │ ├── Streamlines.ts # Road generation from tensor field
│ │ ├── Integrator.ts # RK4/Euler integration
│ │ ├── Graph.ts # Road network graph
│ │ ├── PolygonFinder.ts # City block detection
│ │ ├── PolygonUtil.ts # Polygon operations (JSTS, polyk)
│ │ ├── WaterGenerator.ts # Coastline/river generation
│ │ ├── GridStorage.ts # Spatial hash (d3-quadtree)
│ │ └── index.ts
│ ├── constants.ts # Constants (GENERATION_PHASES, etc.)
│ └── index.ts
│
├── application/ # Use cases, coordinates domain
│ ├── interfaces/
│ │ └── IMapGenerator.ts # Port: generation interface
│ ├── services/
│ │ ├── MapGenerationService.ts # Main orchestration service
│ │ ├── SeededRandom.ts # Deterministic PRNG (Mulberry32)
│ │ ├── AttributeGenerator.ts # Building attribute generators
│ │ ├── RegionalStyleService.ts # Regional style assignment
│ │ └── yield.ts # yieldToMain() for non-blocking
│ └── index.ts
│
├── infrastructure/ # Adapters, external concerns
│ ├── adapters/
│ │ ├── DomainController.ts # Pan/zoom, coordinate transforms
│ │ ├── CanvasWrapper.ts # Canvas 2D drawing operations
│ │ ├── CanvasRenderer.ts # 2D map rendering
│ │ ├── DebugRenderer.ts # Tensor field visualization
│ │ ├── BuildingMeshBuilder.ts # 3D mesh generation (Three.js)
│ │ └── index.ts
│ ├── stores/
│ │ ├── citiesStore.ts # Zustand state management (persist)
│ │ └── index.ts
│ └── index.ts
│
├── presentation/ # React UI
│ ├── components/
│ │ ├── MapCanvas/ # 2D canvas view with pan/zoom
│ │ ├── MapCanvas3D/ # 3D Three.js view (Three.js + drei)
│ │ ├── DebugCanvas/ # Tensor field debug view
│ │ ├── InfoSidebar/ # Building info panel
│ │ ├── ProgressOverlay/ # Generation progress UI
│ │ └── index.ts
│ ├── hooks/
│ │ ├── useMapGeneration.ts # Generation orchestration
│ │ └── index.ts
│ └── index.ts
│
├── integration/ # Entry points
│ ├── CitiesApp.tsx # Main app component
│ ├── CitiesAppMenuBar.tsx # Menu bar with seed/vista controls
│ ├── registerCitiesApp.ts # Registration function
│ └── index.ts
│
└── index.ts # Public exports

```

packages/cities/src/
├── domain/ # Pure logic, no external dependencies
│ ├── entities/
│ │ ├── Vector2.ts # 2D vector with operations
│ │ ├── Tensor.ts # Tensor for procedural generation
│ │ ├── ColourScheme.ts # Color themes for rendering
│ │ └── BuildingData.ts # Building entity + attribute schemas
│ └── geometry/
│ ├── TensorField.ts # Procedural tensor field
│ ├── BasisField.ts # Grid and radial basis fields
│ ├── Streamlines.ts # Road generation from tensor field
│ ├── Integrator.ts # RK4/Euler integration
│ ├── Graph.ts # Road network graph
│ ├── PolygonFinder.ts # City block detection
│ ├── WaterGenerator.ts # Coastline/river generation
│ └── GridStorage.ts # Spatial hash for collision detection
│
├── application/ # Use cases, coordinates domain
│ ├── interfaces/
│ │ └── IMapGenerator.ts # Port: generation interface
│ └── services/
│ ├── MapGenerationService.ts # Main orchestration service
│ ├── SeededRandom.ts # Deterministic PRNG (Mulberry32)
│ └── AttributeGenerator.ts # Building attribute generators
│
├── infrastructure/ # Adapters, external concerns
│ ├── adapters/
│ │ ├── DomainController.ts # Pan/zoom, coordinate transforms
│ │ ├── CanvasWrapper.ts # Canvas 2D drawing operations
│ │ ├── DragController.ts # Interact.js drag handling
│ │ ├── MapRenderer.ts # 2D map rendering
│ │ └── BuildingMeshBuilder.ts # 3D mesh generation (Three.js)
│ ├── workers/
│ │ └── mapGenerator.worker.ts # Web Worker for generation
│ └── stores/
│ └── citiesStore.ts # Zustand state management
│
├── presentation/ # React UI
│ ├── components/
│ │ ├── MapCanvas.tsx # 2D canvas view
│ │ ├── MapCanvas3D.tsx # 3D Three.js view
│ │ └── MapSidebar.tsx # Mantine sidebar
│ └── hooks/
│ └── useMapGeneration.ts # Worker communication hook
│
└── integration/ # Entry points
├── CitiesApp.tsx # Main app component
├── CitiesAppMenuBar.tsx # Menu bar
└── registerCitiesApp.ts # Registration function

```

---

## Core Concepts

### 1. Deterministic Generation

Every city is generated from a seed string. The same seed always produces the same city:

```typescript
const params: GenerationParams = {
  seed: 'tokyo-2077', // Same seed → same city
  width: 800,
  height: 600,
};

const result = await service.generate(params);
```

**Implementation:**

- `SeededRandom` uses MurmurHash3 for strings → uint32, then Mulberry32 for deterministic sequences
- Attribute seeds are composed: `${cityName}-${buildingId}-${attributeId}`

### 2. Tensor Fields for Road Networks

Roads are generated using tensor field advection. Three.js `Vector2` is used directly (no wrapper class).

```
TensorField
├── GridBasisField(theta)     # Grid pattern at angle θ
├── RadialBasisField(centre)  # Radial pattern from centre
└── Noise(gradient)           # Simplex noise distortion
```

Streamlines are traced through the tensor field using RK4 integration, creating organic road networks.

### 3. Polygon Finding for City Blocks

After roads are generated:

1. `Graph` detects intersections from streamlines (uses `isect.bush()`)
2. `PolygonFinder` traces cycles to find city blocks
3. Blocks are shrunk (JSTS buffer negative) to create building footprints
4. Blocks are subdivided recursively if too large
5. Buildings are assigned `RegionalProfile` based on location

### 4. Non-Blocking Generation (No Worker)

Generation runs on the **main thread** with periodic `yieldToMain()` calls to keep UI responsive:

```typescript
// MapGenerationService.ts
import { yieldToMain } from './yield';

async function generate(params, onProgress) {
  // Phase 1: Tensor field
  await yieldToMain();
  onProgress?.('tensor-field', 0.1);

  // Phase 2: Roads
  for (const roadType of ['main', 'major', 'minor']) {
    await yieldToMain();
    onProgress?.(`${roadType}-roads`, progress);
  }
  // ...
}
```

**Why no worker?**

- Web Workers can't load Three.js properly (ES modules issues)
- Main thread chunking with yields provides same responsiveness
- Simpler architecture, no message serialization needed

### 5. 3D Building Meshes

Buildings are extruded from 2D footprints into 3D meshes using Three.js:

```typescript
const geometry = BuildingMeshBuilder.build(building);
// - Walls: ExtrudeGeometry from footprint
// - Roof: flat | gabled | hipped | mansard
// - Roof types use Shape + ShapeGeometry
```

### 6. DRY: Reusing Three.js Utilities

Instead of implementing our own utilities, we use Three.js directly:

| What we DON'T write         | What we USE instead            |
| --------------------------- | ------------------------------ |
| Vector2.ts (~180 lines)     | `THREE.Vector2`                |
| ColorParser.ts (~200 lines) | `THREE.Color`                  |
| BoundingBox.ts (~100 lines) | `THREE.Box2`                   |
| Math helpers (~50 lines)    | `THREE.MathUtils`              |
| PRNG (~30 lines)            | `THREE.MathUtils.seededRandom` |

This saves ~560 lines of code and ensures perfect 2D/3D integration.

---

## Data Flow

```
User Input (seed)
       │
       ▼
CitiesApp.tsx
       │
       ▼
useMapGeneration.ts
       │
       ▼
MapGenerationService.generate(params)
       │
       ├──► TensorField.create()
       │         ├── GridBasisField (procedural)
       │         └── RadialBasisField (optional)
       │
       ├──► WaterGenerator.createCoast() / createRiver()
       │
       ├──► Streamlines.trace(tensorField)
       │         └── RK4Integrator
       │
       ├──► Graph.detect(streamlines)
       │
       ├──► PolygonFinder.find(graph)
       │
       ├──► RegionalStyleService.assignProfiles()
       │
       ├──► Buildings from polygons
       │         └── AttributeGenerator.assignAttributes()
       │
       ▼
GeneratedMapData + Building[]
       │
       ▼
MapCanvas / MapCanvas3D / DebugCanvas
```

**Note:** The service uses `yieldToMain()` between phases to keep the UI responsive. No Web Worker needed.

---

## Key Interfaces

### IMapGenerator

```typescript
interface IMapGenerator {
  generate(params: GenerationParams, onProgress?: ProgressCallback): Promise<GenerationResult>;
}

interface GenerationParams {
  seed: string;
  width: number;
  height: number;
  tensorFields?: TensorFieldConfig[];
  coastline?: CoastlineConfig;
  river?: RiverConfig;
  roads?: RoadsConfig;
  buildings?: BuildingsConfig;
}

interface GenerationResult {
  mapData: GeneratedMapData;
  buildings: Building[];
}

type ProgressCallback = (phase: GenerationPhase, progress: number) => void;

type GenerationPhase =
  | 'initializing'
  | 'tensor-field'
  | 'coastline'
  | 'river'
  | 'main-roads'
  | 'major-roads'
  | 'minor-roads'
  | 'intersections'
  | 'blocks'
  | 'shrink'
  | 'divide'
  | 'buildings'
  | 'attributes'
  | 'complete';
```

### Building

```typescript
interface Building {
  id: string;
  footprint: Vector2[]; // THREE.Vector2[]
  height: number;
  roofType: RoofType;
  attributes: BuildingAttributes;
}

type RoofType = 'flat' | 'gabled' | 'hipped' | 'mansard';

interface BuildingAttributes {
  residents: number;
  manager: string;
  ipAddress: string;
  securityLevel: 'low' | 'medium' | 'high' | 'critical';
  buildingCode: string;
  neighborhoodId: string;
}
```

### GeneratedMapData

```typescript
interface GeneratedMapData {
  roads: {
    main: Vector2[][];
    major: Vector2[][];
    minor: Vector2[][];
  };
  coastline: Vector2[];
  seaPolygon: Vector2[];
  riverPolygon: Vector2[];
  parks: Vector2[][];
}
```

---

## No Worker Protocol

The generation now runs directly on the main thread with `yieldToMain()` calls between phases. This is simpler than the Web Worker approach:

```typescript
// Instead of postMessage between threads:
// ❌ Worker: self.postMessage({ type: 'progress', phase, pct })
// ❌ Main: worker.onmessage = ...

// We use direct callbacks:
const result = await service.generate(params, (phase, pct) => {
  // Update UI directly
  setProgress({ phase, pct });
});
```

Benefits:

- No message serialization needed (Vector2 stays as THREE.Vector2)
- Simpler debugging
- Works with Three.js dependencies

---

## State Management (Zustand)

```typescript
interface CitiesStore {
  // Persisted to localStorage
  seed: string;
  viewMode: '2d' | '3d' | 'debug';
  colorSchemeId: string;
  debugShowTensors: boolean;
  debugShowCenters: boolean;
  debugShowGridLines: boolean;

  // Runtime (not persisted)
  generation: {
    status: 'idle' | 'generating' | 'done' | 'error';
    phase: GenerationPhase;
    progress: number;
    error: string | null;
  };
  mapData: SerializedMapData | null;
  buildings: SerializedBuilding[];
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;

  // Actions
  setSeed: (seed: string) => void;
  setViewMode: (mode: '2d' | '3d' | 'debug') => void;
  setColorScheme: (id: string) => void;
  setGenerating: (phase: GenerationPhase, progress: number) => void;
  setGenerationDone: (mapData: MapData, buildings: Building[]) => void;
  setGenerationError: (error: string) => void;
  selectBuilding: (id: string | null) => void;
  hoverBuilding: (id: string | null) => void;
  setDebugToggle: (key: string, value: boolean) => void;
}
```

The store uses `persist` middleware from Zustand with `partialize` to only persist UI preferences.

---

## Color Schemes

13 predefined color schemes for map rendering:

```typescript
const COLOUR_SCHEMES = {
  Default: { bgColour, seaColour, grassColour, ... },
  Apple: { ... },
  AppleDark: { ... },
  Assassin: { ... },
  Drawn: { ... },
  Drawn2: { ... },
  Google: { ... },
  GoogleNoZoom: { ... },
  Heightmap: { ... },
  Paper: { ... },
  SubtleGrey: { ... },
  UltraLight: { ... },
  Wy: { ... },
};
```

---

## Integration with fde-desktop

```typescript
// In your app's entry point
import { registerCitiesApp } from '@fde-desktop/cities';

registerCitiesApp({
  appId: 'cities',
  appName: 'Cities',
  fcIcon: 'FcGlobe',
  defaultWidth: 900,
  defaultHeight: 600,
});

// CitiesApp appears in the launcher
```

The app provides:

- **2D view**: Canvas-based map with pan/zoom/drag
- **3D view**: Three.js + @react-three/fiber with OrbitControls
- **Debug view**: Tensor field visualization with cross glyphs
- **InfoSidebar**: Building list, stats, selection
- **ProgressOverlay**: Generation progress with phases
- **Seed input**: Deterministic regeneration

### View Modes

```typescript
type ViewMode = '2d' | '3d' | 'debug';

// 2D: Canvas rendering with pseudo-3D at high zoom
// 3D: Three.js with extruded buildings, OrbitControls
// Debug: Tensor field visualization (cross glyphs, centers, grid lines)
```

---

## Testing Strategy

```
domain/         → Pure unit tests (no mocks needed, uses THREE.Vector2)
application/    → Service tests with yieldToMain mocking
infrastructure/ → Adapter tests with canvas mocks
presentation/   → React Testing Library + jsdom
```

Run tests:

```bash
cd packages/cities
bun run test
bun run typecheck
bun run lint
```

---

## Implementation Summary

| Phase    | Status      | Description                                                                                                   |
| -------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| Phase 1  | ✅ Complete | Domain fundamentals (Tensor, Building, RegionalProfile, ColourScheme, constants)                              |
| Phase 2  | ✅ Complete | Domain geometry (TensorField, BasisField, GridStorage, Integrator)                                            |
| Phase 3  | ✅ Complete | Streamlines (road generation with RK4)                                                                        |
| Phase 4  | ✅ Complete | Graph + PolygonFinder (intersections, city blocks)                                                            |
| Phase 5  | ✅ Complete | WaterGenerator (coastline, river)                                                                             |
| Phase 6  | ✅ Complete | Application services (MapGenerationService, SeededRandom, AttributeGenerator, RegionalStyleService)           |
| Phase 7  | ✅ Complete | Infrastructure adapters (DomainController, CanvasWrapper, CanvasRenderer, DebugRenderer, BuildingMeshBuilder) |
| Phase 8  | ✅ Complete | Non-blocking generation (yieldToMain, removed Worker)                                                         |
| Phase 9  | ✅ Complete | Presentation (MapCanvas, MapCanvas3D, DebugCanvas, InfoSidebar, ProgressOverlay, hooks)                       |
| Phase 10 | ✅ Complete | Integration (CitiesApp, CitiesAppMenuBar, citiesStore, registerCitiesApp)                                     |
| Phase 11 | ✅ Complete | Tests & Quality (191 tests passing)                                                                           |

**Key changes from original architecture:**

- No Web Worker (uses yieldToMain instead)
- Uses THREE.Vector2 directly (no wrapper)
- 3 view modes: 2D, 3D, Debug
- Regional profiles for neighborhood styles
- Zustand store with persist middleware

---

## Future Enhancements

1. **Texture Support**: BuildingMeshBuilder ready for material textures
2. **Shadows**: DirectionalLight with shadow maps in MapCanvas3D
3. **More Roof Types**: Gambrel, shed roofs
4. **Building Interiors**: Floor subdivision, room generation
5. **Terrain**: Height map integration
6. **Export**: STL/OBJ export for 3D printing
