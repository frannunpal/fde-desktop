---
title: Cities Package — CGA Shape Architecture
created: 2026-04-24
updated: 2026-04-24
type: concept
tags: [cities, cga, shape, grammar, procedural, generation]
sources: [raw/../docs/cities/architecture.md]
---

# `packages/cities` — Architecture Notes

Architecture and design notes for the procedural city generation package. For step-by-step implementation see `action_plan.md`.

## 1. CGA Shape → TypeScript Concepts

Direct mapping from the *"Procedural Modeling of Buildings"* paper (Müller et al., 2006) to TypeScript abstractions in this library.

### 1.1 Paper Concepts

| Paper | TypeScript | Description |
|---|---|---|
| **Shape** | `Shape` interface | `{ id, symbol, scope, active, isTerminal, meshData? }` |
| **Scope (OBB)** | `Scope3D` | Oriented Bounding Box: origin P + axes X/Y/Z + size S. Not an AABB. |
| **Production Rule** | `RuleDefinition` | `{ id, priority, predecessor, condition?, probability?, actions[] }` |
| **Subdiv split** | `RuleAction { type: 'subdiv' }` | Divide scope by axis. Supports absolute and relative values (`r`). |
| **Repeat split** | `RuleAction { type: 'repeat' }` | Tile an element. `repetitions = ⌈scope.size / tileSize⌉` |
| **Comp split** | `RuleAction { type: 'comp' }` | Extract faces/edges/vertices as 2D scopes aligned to their normals. |
| **I(objId)** | `RuleAction { type: 'instance' }` | Terminal: insert geometry (cube, quad, cylinder, .obj file). |
| **T/R/S** | `RuleAction { type: 'translate' / 'rotate' / 'scale' }` | Scope transformations. |
| **`[` / `]`** | `RuleAction { type: 'push' / 'pop' }` | Scope stack for L-system branching. |
| **Snap** | `RuleAction { type: 'snap' }` | Snapping to dominant construction planes. Modifies `XS/YS/ZS` splits. |
| **Roof(type, angle)** | `RuleAction { type: 'roof' }` | Generate roof geometry from footprint. |
| **Occlusion query** | `RuleCondition { type: 'occ' }` | Query Octree if scope is occluded (none/part/full). |
| **Shape.visible** | `RuleCondition { type: 'visible' }` | Check visibility from street (via CityGraph). |
| **Derivation tree** | `DerivationNode` | Shapes marked as inactive (not deleted) for historical queries. |
| **Priority derivation** | `RuleEngine.derive()` | Breadth-first by priority: process highest-priority rule's shape first. |
| **Non-terminal (V)** | `shape.isTerminal = false` | Subject to more rules. |
| **Terminal (Σ)** | `shape.isTerminal = true` | Rendered; not replaced further. |

### 1.2 Additional Concepts (not in paper)

| Concept | Implementation | Motivation |
|---|---|---|
| **String seed** | `SeededRandom(cityName: string)` | Same city name → same data always. MurmurHash3-inspired hash to uint32. |
| **CityGraph** | `CityGraph` | Urban graph: nodes (building/street/lot/park) + edges (adjacent/fronts/contains). Needed for `Shape.visible("street")`. |
| **StyleProfile** | `StyleProfile` | Regional parameters: height ranges, materials with weights, roof types with weights. |
| **LoDLevel** | `LoDLevel` enum | LOW/MEDIUM/HIGH controls what's generated (windows, doors, metadata, max polygons). |
| **AttributeRegistry** | Injectable class (no singleton) | extensible attributes per instance: residents, ipAddress, buildingManager, custom. `attributeId` included in seed for determinism per-attribute. |
| **MeshData / BuildingMesh** | `{ vertices, normals, uvs, indices, materialId }` | Grammar output ready for `THREE.BufferGeometry`. |
| **RoofGenerator** | Simplified straight skeleton | Real geometry for gabled/hipped/mansard from footprint. Convex-only in MVP. |
| **CityEventEmitter** | Typed event emitter | `building:generated`, `city:generation-complete`, `rule:applied`, etc. No singleton. |
| **DerivationInspector** | Toggle on/off | Logs `RuleApplication` for debugging without production overhead. |
| **BuildingViewer** | Lazy 2D/3D wrapper | Three.js as optional peer dep. Detects availability at runtime. Fallback to Canvas 2D. |

---

## 2. Design Decisions

### 2.1 Why Scope3D and not AABB

The paper defines scope as an Oriented Bounding Box (OBB): an origin P plus three orthogonal unit vectors X/Y/Z plus a size S. This is fundamental for:

- Angled roofs (not aligned with world axes)
- Paper's Petronas Tower: 45° rotated cube
- `Comp("faces")` extracts 2D scopes aligned to each face's normal — impossible with AABB

### 2.2 Why shapes are never deleted

The paper is explicit: replaced shapes are marked as **inactive**, never deleted. This is necessary for:
- Occlusion queries against parent shapes (`"noparent"` subset)
- Queries against active shapes vs. full history (`"active"` vs. `"all"`)
- The derivation tree for debugging

### 2.3 Why priority-based and not depth-first

The paper justifies breadth-first derivation by priority: guarantees the model evolves from low detail to high detail in a controlled way. Depth-first would generate fine details in one corner before having the building's mass complete.

### 2.4 Why AttributeRegistry injectable (no singleton)

Two component instances with different cities must be able to have different attribute registries. A shared singleton would make this impossible. The injectable pattern also facilitates testing (empty registry or with mocks).

### 2.5 Why `seed: string | number` throughout the system

The seed as a string (city name) flows from `GenerationParams` to each `SeededRandom` of each attribute. Each attribute's seed is composite: `"${cityName}-${buildingId}-${attributeId}"`. This guarantees:
- Same city → same buildings
- Same building → same IP, same manager
- Different attributes from same building → independent values

### 2.6 Why straight skeleton only convex in MVP

The complete Aichholzer/Eppstein algorithm for concave polygon straight skeleton is O(n log n) and non-trivial. For MVP, rectangular footprints (simple lots) are convex. Full implementation planned for Phase 5.

---

## 3. Layer Structure

```
packages/cities/src/

Domain (pure logic, no React, no Three.js, no I/O)
├── domain/
│   ├── geometry/       Scope3D, MeshData — pure geometric types
│   ├── entities/       Building, Floor, Room, Window, Door, Footprint, CityGraph, StyleProfile, LoDLevel
│   ├── attributes/     AttributeSchema, AttributeRegistry, AttributeGenerators, PREDEFINED_SCHEMAS
│   ├── rules/          Grammar, RuleDefinition, RuleAction, RuleCondition, RuleEngine
│   ├── events/         CityEventEmitter, EventTypes
│   └── serialization/  CitySerializer, CityDeserializer, SchemaMigration

Application (ports — interfaces the domain exposes outward)
├── application/
│   ├── interfaces/     IBuildingGenerator, ICityGenerator, ISnapLineProvider, IStyleProvider
│   └── services/       RuleCompiler, DerivationTree, DerivationInspector, GenerationParams

Infrastructure (adapters — concrete implementations of ports)
├── infrastructure/
│   ├── adapters/       CGAShapeGenerator, OcclusionQuery, SnapLineEngine, RoofGenerator
│   └── primitives/     Vector3, Polygon, Octree, SeededRandom  ← only here

Presentation (React, optional Three.js)
└── presentation/
    ├── components/     BuildingViewer (wrapper), BuildingViewer3DInner (R3F, lazy), BuildingViewer2D, BuildingTooltip, CityMap, RuleInspector
    ├── lod/            LoDManager, LoDStrategies
    └── hooks/          useBuildingInteractions, useCityData, useLoD
```

**Dependency rule (inward only):**
- `domain/` imports nothing outside the domain
- `application/` imports from `domain/`
- `infrastructure/` imports from `application/` and `domain/`
- `presentation/` imports from `application/` and `domain/`; never from `infrastructure/` directly

---

## 4. Complete Generation Flow

```
CityName ("Madrid")
    │
    ▼
SeededRandom("Madrid") → uint32 hash → Mulberry32 sequence
    │
    ▼
CGAShapeGenerator.generateCity({ seed: "Madrid", lots: [...], styleProfile })
    │
    ├─ For each lot:
    │   ├─ createBuilding(params, registry) → BuildingEntity (no geometry yet)
    │   ├─ RuleEngine.derive([axiom]) → Shape[] terminals
    │   │   ├─ Priority 1: mass model (Subdiv/Repeat on X/Y/Z)
    │   │   ├─ Priority 2: facade (Comp("sidefaces") → 2D scopes)
    │   │   ├─ Priority 3: windows/doors (Repeat + occlusion check)
    │   │   └─ Priority 4: roof (RoofGenerator → MeshData)
    │   └─ BuildingMesh { meshes: MeshData[] }
    │
    ├─ CityGraph.addNode/addEdge for each building + street
    ├─ AttributeRegistry.generateAttributes for each building
    └─ CityEventEmitter.emit('city:generation-complete', result)
    │
    ▼
{ buildings: BuildingEntity[], graph: CityGraph, meshes: Map<buildingId, BuildingMesh> }
    │
    ▼
Presentation:
├─ CityMap (Canvas 2D) — footprints with hover/click
└─ BuildingViewer → detects 'three' → BuildingViewer3DInner (R3F) | BuildingViewer2D
```

---

## 5. CGA Shape Grammar Contract (executive summary)

A **Shape** is: `{ id, symbol, scope: Scope3D, active: boolean, isTerminal: boolean, meshData?: MeshData[] }`

A **RuleDefinition** is: `{ id, priority, predecessor, condition?, probability?, actions: RuleAction[] }`

A **RuleAction** can be:
- `subdiv` — divide scope by axis with absolute or relative sizes (`r`)
- `repeat` — tile along an axis; `repetitions = ⌈size/tileSize⌉`
- `comp` — extract faces/edges/vertices as aligned 2D scopes
- `instance` — insert terminal mesh (cube, quad, cylinder, file)
- `translate / rotate / scale` — transform current scope
- `push / pop` — scope stack
- `snap` — snapping to global construction planes
- `roof` — generate roof geometry and create child shape
- `terminal` — mark shape as terminal (no more rules)

A **RuleCondition** can be:
- `occ` — occlusion query (none/part/full) against octree subset
- `visible` — sightline visibility toward street/target
- `param-compare` — guard on numeric parameter (`h > 9`)
- `scope-size` — guard on scope dimension (`scope.y > 3`)

The **RuleEngine** loops: selects the active non-terminal shape whose rule has highest priority → evaluates condition → selects rule (stochastic) → applies actions → marks shape as inactive → adds successors. Terminates when no active non-terminals remain or `maxIterations` reached.

---

## 6. Pending Implementation Notes

| Area | Note |
|---|---|
| `extractFaceScopes()` | Must align each 2D scope to its face's normal. For front face (−Z): axisX = scope.axisX, axisY = scope.axisY, axisZ = -scope.axisZ, size.z = 0. |
| Snapped splits (`XS/YS/ZS`) | When finding snap planes in scope, split divides into sub-splits before and after each snap line. For `subdiv` only alters nearest split; for `repeat` divides range into parts. |
| Occlusion vs. scope occlusion | `Shape.occ` = complete shape's OBB. `Scope.occ` = only current scope. Most cases use `Shape.occ("noparent")`. |
| `straight skeleton` convex | Simplified algorithm: inset polygon at constant velocity until edges collide. Only valid for convex footprints. |
| `RoofType.gambrel` | Not in current enum — add before implementing `RoofGenerator`. Paper mentions it in fig.7. |
| `BuildingViewer3DInner` | `mesh` prop comes pre-computed by `CGAShapeGenerator`. Component doesn't generate geometry, only renders it. |
| Serialization of `seed` | `CitySerializer` must save original `seed` (string or number), not the hashed uint32. `SerializedCity.seed: string \| number`. |