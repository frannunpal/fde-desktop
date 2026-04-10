# Cities — Architecture

> Arquitectura hexagonal del paquete `packages/cities`. Para el plan de implementación ver [`ACTION_PLAN.md`](../../packages/cities/ACTION_PLAN.md).

---

## Overview

Cities es un generador procedural de ciudades 2D/3D integrado en fde-desktop. Utiliza una arquitectura hexagonal (también conocida como "ports and adapters") para separar la lógica de dominio pura de los adaptadores de infraestructura y la presentación.

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRESENTATION                             │
│  React components (MapCanvas, MapCanvas3D, MapSidebar)         │
│  Hooks (useMapGeneration)                                       │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                      APPLICATION                                │
│  Services (MapGenerationService, SeededRandom,                 │
│            AttributeGenerator)                                  │
│  Interfaces (IMapGenerator, GenerationParams)                  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                         DOMAIN                                  │
│  Entities (Vector2, Tensor, BuildingData, ColourScheme)        │
│  Geometry (TensorField, Streamlines, Graph, PolygonFinder,     │
│            WaterGenerator, GridStorage, Integrator)             │
└─────────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────────┐
│                     INFRASTRUCTURE                              │
│  Adapters (DomainController, CanvasWrapper, MapRenderer,         │
│            DragController, BuildingMeshBuilder)                 │
│  Workers (mapGenerator.worker)                                 │
│  Stores (citiesStore - Zustand)                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## Directory Structure

```
packages/cities/src/
├── domain/                          # Pure logic, no external dependencies
│   ├── entities/
│   │   ├── Vector2.ts               # 2D vector with operations
│   │   ├── Tensor.ts                # Tensor for procedural generation
│   │   ├── ColourScheme.ts         # Color themes for rendering
│   │   └── BuildingData.ts         # Building entity + attribute schemas
│   └── geometry/
│       ├── TensorField.ts          # Procedural tensor field
│       ├── BasisField.ts           # Grid and radial basis fields
│       ├── Streamlines.ts          # Road generation from tensor field
│       ├── Integrator.ts           # RK4/Euler integration
│       ├── Graph.ts                # Road network graph
│       ├── PolygonFinder.ts        # City block detection
│       ├── WaterGenerator.ts       # Coastline/river generation
│       └── GridStorage.ts          # Spatial hash for collision detection
│
├── application/                     # Use cases, coordinates domain
│   ├── interfaces/
│   │   └── IMapGenerator.ts        # Port: generation interface
│   └── services/
│       ├── MapGenerationService.ts # Main orchestration service
│       ├── SeededRandom.ts        # Deterministic PRNG (Mulberry32)
│       └── AttributeGenerator.ts   # Building attribute generators
│
├── infrastructure/                  # Adapters, external concerns
│   ├── adapters/
│   │   ├── DomainController.ts    # Pan/zoom, coordinate transforms
│   │   ├── CanvasWrapper.ts       # Canvas 2D drawing operations
│   │   ├── DragController.ts      # Interact.js drag handling
│   │   ├── MapRenderer.ts         # 2D map rendering
│   │   └── BuildingMeshBuilder.ts # 3D mesh generation (Three.js)
│   ├── workers/
│   │   └── mapGenerator.worker.ts  # Web Worker for generation
│   └── stores/
│       └── citiesStore.ts          # Zustand state management
│
├── presentation/                    # React UI
│   ├── components/
│   │   ├── MapCanvas.tsx           # 2D canvas view
│   │   ├── MapCanvas3D.tsx         # 3D Three.js view
│   │   └── MapSidebar.tsx          # Mantine sidebar
│   └── hooks/
│       └── useMapGeneration.ts      # Worker communication hook
│
└── integration/                     # Entry points
    ├── CitiesApp.tsx               # Main app component
    ├── CitiesAppMenuBar.tsx        # Menu bar
    └── registerCitiesApp.ts         # Registration function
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

- `SeededRandom` uses MurmurHash3-inspired hashing to convert strings to uint32
- Mulberry32 PRNG provides deterministic random sequences
- Attribute seeds are composed: `${cityName}-${buildingId}-${attributeId}`

### 2. Tensor Fields for Road Networks

Roads are generated using tensor field advection:

```
TensorField
├── GridBasisField(theta)     # Grid pattern at angle θ
├── RadialBasisField(centre)  # Radial pattern from centre
└── Noise(gradient)           # Perlin noise distortion
```

Streamlines are traced through the tensor field using RK4 integration, creating organic road networks.

### 3. Polygon Finding for City Blocks

After roads are generated:

1. `Graph` detects intersections from streamlines
2. `PolygonFinder` traces cycles to find city blocks
3. Blocks are shrunk to create building footprints
4. Buildings are subdivided and assigned attributes

### 4. Web Worker for Responsive UI

Generation runs in a Web Worker to keep the main thread responsive:

```typescript
// Main thread - useMapGeneration.ts
useEffect(() => {
  const worker = new Worker(
    new URL('../../infrastructure/workers/mapGenerator.worker.ts', import.meta.url),
    { type: 'module' }, // Required for ES module imports
  );

  worker.onmessage = event => {
    if (event.data.type === 'ready') {
      // Worker is ready to receive messages
      workerReadyRef.current = true;
    }
    // ... handle other message types
  };
}, []);

// Worker thread - mapGenerator.worker.ts
// Top-level await for ES module loading
import { MapGenerationService } from '../../application/services/MapGenerationService';

self.onmessage = async event => {
  if (event.data.type === 'generate') {
    const result = await new MapGenerationService().generate(params);
    self.postMessage({ type: 'done', ...result });
  }
};

// Signal ready AFTER setting up onmessage
self.postMessage({ type: 'ready' });
```

**Critical**: The main thread must wait for the `{ type: 'ready' }` message before sending work to avoid race conditions with module loading.

### 5. 3D Building Meshes

Buildings are extruded from 2D footprints into 3D meshes:

```typescript
const geometry = BuildingMeshBuilder.build(building);
// - Walls: extruded from footprint
// - Roof: flat | gabled | hipped | mansard
// - Normals: flat shading (per-face)
// - UVs: proportional to wall perimeter
```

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
Web Worker
      │
      ▼
MapGenerationService.generate(params)
      │
      ├──► TensorField.create()
      │         ├── GridBasisField (procedural)
      │         └── RadialBasisField (optional)
      │
      ├──► Streamlines.trace(tensorField)
      │         └── RK4Integrator
      │
      ├──► Graph.detect(streamlines)
      │
      ├──► PolygonFinder.find(graph)
      │
      ├──► Buildings from polygons
      │         └── AttributeGenerator.assignAttributes()
      │
      ▼
SerializedMapData + BuildingData[]
      │
      ▼
Deserialization (main thread)
      │
      ▼
MapCanvas / MapCanvas3D
```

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
  map2D: GeneratedMapData;
  buildings: BuildingData[];
}
```

### BuildingData

```typescript
interface BuildingData {
  id: string;
  footprint: Vector2[];
  height: number;
  roofType: 'flat' | 'gabled' | 'hipped' | 'mansard';
  materialId: string;
  attributes: Record<string, string | number | boolean>;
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

## Worker Protocol

The worker communicates via typed messages:

```typescript
// Input
type WorkerInput = { type: 'generate'; params: GenerationParams } | { type: 'cancel' };

// Output
type WorkerOutput =
  | { type: 'progress'; phase: GenerationPhase; pct: number }
  | { type: 'done'; map2D: SerializedMapData; buildings: SerializedBuildingData[] }
  | { type: 'error'; message: string };
```

---

## State Management (Zustand)

```typescript
interface CitiesStore {
  seed: string;
  viewMode: '2d' | '3d';
  debugMode: boolean;
  selectedBuildingId: string | null;
  selectedColourScheme: string;

  setSeed: (seed: string) => void;
  setViewMode: (mode: '2d' | '3d') => void;
  setDebugMode: (debug: boolean) => void;
  setSelectedBuildingId: (id: string | null) => void;
  setSelectedColourScheme: (scheme: string) => void;
}
```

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
- **Sidebar**: Building list, stats, style controls
- **Seed input**: Deterministic regeneration

---

## Testing Strategy

```
domain/         → Pure unit tests (no mocks needed)
application/    → Service tests with mock interfaces
infrastructure/ → Adapter tests with mock canvas/Worker
presentation/   → React Testing Library + jsdom
```

Run tests:

```bash
cd packages/cities
bun run test
bun run typecheck
```

---

## Implementation Summary

| Phase   | Status      | Description                                              |
| ------- | ----------- | -------------------------------------------------------- |
| Phase 1 | ✅ Complete | Domain fundamentals (Vector2, Tensor, GridStorage, etc.) |
| Phase 2 | ✅ Complete | Application layer (MapGenerationService, SeededRandom)   |
| Phase 3 | ✅ Complete | Infrastructure adapters (Canvas, Drag, Render)           |
| Phase 4 | ✅ Complete | Web Worker (generation off main thread)                  |
| Phase 5 | ✅ Complete | 3D View (BuildingMeshBuilder, MapCanvas3D)               |
| Phase 6 | ✅ Complete | Presentation (MapCanvas, MapSidebar, hooks)              |
| Phase 7 | ✅ Complete | Integration (CitiesApp, MenuBar, Store)                  |
| Phase 8 | ✅ Complete | QA (tests pass, manual verification pending)             |

---

## Future Enhancements

1. **Texture Support**: BuildingMeshBuilder ready for material textures
2. **Shadows**: DirectionalLight with shadow maps in MapCanvas3D
3. **More Roof Types**: Gambrel, shed roofs
4. **Building Interiors**: Floor subdivision, room generation
5. **Terrain**: Height map integration
6. **Export**: STL/OBJ export for 3D printing
