# Cities — Action Plan (Reescritura Completa)

> **Instrucción para el agente:** Marca cada tarea con `[x]` en cuanto esté completada. No marques tareas que no estén implementadas y verificadas.

---

## Resumen

Se reescribe `packages/cities` desde cero, portando el algoritmo de MapGenerator pero siguiendo arquitectura hexagonal limpia. El resultado será un generador procedural de ciudades determinista que funciona como una app más del desktop.

---

## Análisis del MapGenerator Original

### Flujo de Generación

```
Seed (string) → MurmurHash3 → uint32 seed
               ↓
        SeededRandom (PRNG determinista)
               ↓
       ┌───────────────────────┐
       │ TensorField.create()   │
       │ - Grid(θ) - ángulo     │
       │ - Radial(centro)       │
       └───────────────────────┘
               ↓
       ┌───────────────────────┐
       │ WaterGenerator         │
       │ - createCoast()       │
       │ - createRiver()       │
       │ - JSTS para polígonos │
       └───────────────────────┘
               ↓
       ┌───────────────────────┐
       │ Streamlines            │
       │ - RK4 integration      │
       │ - GridStorage colisiones│
       │ - simplify-js          │
       └───────────────────────┘
               ↓
       ┌───────────────────────┐
       │ Graph.detectIntersects│
       │ - isect library       │
       │ - d3-quadtree spatial │
       └───────────────────────┘
               ↓
       ┌───────────────────────┐
       │ PolygonFinder          │
       │ - findPolygons()      │
       │ - shrink() JSTS buffer│
       │ - divide() recursive  │
       └───────────────────────┘
               ↓
       ┌───────────────────────┐
       │ Buildings              │
       │ - assignAttributes()  │
       │ - seed: "{city}-{id}" │
       └───────────────────────┘
               ↓
       GeneratedMap + BuildingData[]
```

### Componentes Clave (del original)

| Componente       | Archivo                   | Propósito                     |
| ---------------- | ------------------------- | ----------------------------- |
| `Vector`         | `vector.ts`               | Matemáticas 2D                |
| `Tensor`         | `impl/tensor.ts`          | Tensor 2x2 simétrico          |
| `TensorField`    | `impl/tensor_field.ts`    | Combina campos base + ruido   |
| `BasisField`     | `impl/basis_field.ts`     | Grid y Radial                 |
| `GridStorage`    | `impl/grid_storage.ts`    | Hash espacial para colisiones |
| `Integrator`     | `impl/integrator.ts`      | Euler y RK4                   |
| `Streamlines`    | `impl/streamlines.ts`     | Trazado de carreteras         |
| `Graph`          | `impl/graph.ts`           | Intersecciones con isect      |
| `PolygonFinder`  | `impl/polygon_finder.ts`  | Manzanas                      |
| `PolygonUtil`    | `impl/polygon_util.ts`    | JSTS operations               |
| `WaterGenerator` | `impl/water_generator.ts` | Costa y ríos                  |

---

## Arquitectura Hexagonal

```
packages/cities/src/
├── domain/                          # PURA - sin dependencias externas
│   ├── entities/
│   │   ├── Vector2.ts               # Vector 2D con operaciones
│   │   ├── Tensor.ts                # Tensor para campos direccionales
│   │   ├── ColourScheme.ts          # Esquemas de color
│   │   └── BuildingData.ts          # Entidad edificio + schemas
│   └── geometry/
│       ├── TensorField.ts           # Campo tensorial procedural
│       ├── BasisField.ts            # Campos base (Grid, Radial)
│       ├── Streamlines.ts           # Trazado de carreteras
│       ├── Integrator.ts            # Integración RK4/Euler
│       ├── Graph.ts                 # Grafo de intersecciones
│       ├── PolygonFinder.ts         # Detección de manzanas
│       ├── WaterGenerator.ts        # Costa y ríos
│       ├── GridStorage.ts           # Hash espacial
│       └── PolygonUtil.ts           # Operaciones con JSTS
│
├── application/                     # Use cases - coordina domain
│   ├── interfaces/
│   │   └── IMapGenerator.ts         # Puerto
│   └── services/
│       ├── MapGenerationService.ts  # Orquestador principal
│       ├── SeededRandom.ts          # PRNG determinista (Mulberry32)
│       └── AttributeGenerator.ts    # Generadores de atributos
│
├── infrastructure/                   # Adaptadores
│   ├── adapters/
│   │   ├── DomainController.ts      # Pan/zoom/transform
│   │   ├── CanvasWrapper.ts         # Dibujo 2D
│   │   ├── DragController.ts        # Interacción
│   │   ├── MapRenderer.ts           # Render 2D
│   │   └── BuildingMeshBuilder.ts   # Meshes 3D
│   ├── workers/
│   │   └── mapGenerator.worker.ts   # Web Worker
│   └── stores/
│       └── citiesStore.ts           # Zustand
│
├── presentation/                    # UI React
│   ├── components/
│   │   ├── MapCanvas.tsx
│   │   ├── MapCanvas3D.tsx
│   │   └── MapSidebar.tsx
│   └── hooks/
│       └── useMapGeneration.ts
│
└── integration/
    ├── CitiesApp.tsx
    ├── CitiesAppMenuBar.tsx
    └── registerCitiesApp.ts
```

---

## Reglas de Implementación

1. **DRY**: No repetir código de programming_rules.md
2. **Hexagonal**: Domain → Application → Infrastructure → Presentation
3. **Tests**: Todo archivo `.ts` lleva su `.test.ts`
4. **Patrón AAA**: Arrange, Act, Assert en tests
5. **Sin singleton**: DomainController, CanvasWrapper se instancian
6. **Sin window**: CanvasWrapper recibe dimensiones en constructor
7. **Worker**: Siempre enviar `{ type: 'ready' }` tras carga de módulos
8. **Determinismo**: Misma seed → misma ciudad

---

## Dependencias

```json
{
  "dependencies": {
    "d3-quadtree": "^3.0.1",
    "interactjs": "^1.10.27",
    "isect": "^3.0.2",
    "jsts": "^2.12.1",
    "polyk": "^0.24.0",
    "simplex-noise": "^4.0.3",
    "simplify-js": "^1.2.4"
  },
  "peerDependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zustand": "^5.0.12",
    "@fde-desktop/fde-core": "*"
  },
  "peerDependenciesMeta": {
    "three": { "optional": true },
    "@react-three/fiber": { "optional": true },
    "@react-three/drei": { "optional": true }
  }
}
```

---

## Fase 1 — Domain: Vector2 y Fundamentos

- [ ] **1.1** `domain/entities/Vector2.ts`
  - **Decisión: Implementación propia** (no usar librería externa)
  - **Razón:** Solo necesitamos Vector2 (no Vector3/Vector4), el código es ~100 líneas, control total sobre inmutabilidad
  - Clase inmutable con operaciones: add, sub, multiply, divide, multiplyScalar, divideScalar, negate
  - Propiedades de instancia: x, y, length (getter), lengthSq (getter), angle (getter)
  - Métodos de instancia:
    - clone(): Vector2
    - copy(v): void (mutate, para avoid allocation)
    - set(x, y): void (mutate)
    - add(v), sub(v), multiply(v), divide(v): Vector2
    - multiplyScalar(s), divideScalar(s): Vector2
    - negate(): Vector2
    - dot(v): number, cross(v): number
    - normalize(), setLength(len): Vector2
    - distanceTo(v), distanceToSquared(v): number
    - lerp(v, t): Vector2
    - rotateAround(center, angle): Vector2
    - equals(v): boolean, equalsEpsilon(v, epsilon): boolean
    - toArray(): [number, number]
  - Métodos estáticos:
    - zero(): Vector2
    - fromScalar(s): Vector2
    - fromArray(arr: [number, number]): Vector2
    - angleBetween(v1, v2): number
    - lerp(v1, v2, t): Vector2
  - **Tests:**
    - Operaciones básicas devuelven nueva instancia (inmutabilidad)
    - Operaciones geométricas (dot, cross, distance)
    - Normalización y setLength
    - rotateAround funciona correctamente
    - equalsEpsilon para comparaciones con tolerancia
    - copy() muta sin alocar

- [ ] **1.2** `domain/entities/Tensor.ts`
  - Clase para tensores 2x2 simétricos
  - Matriz interna: [cos(2θ), sin(2θ)] con magnitud r
  - Métodos: getMajor(), getMinor(), add(), rotate(), scale()
  - Estáticos: zero(), fromAngle(), fromVector()
  - **Tests:**
    - getMajor devuelve vector unitario en dirección principal
    - getMinor perpendicular a major
    - Rotación preserva magnitud
    - fromAngle crea tensor correcto

- [ ] **1.3** `domain/entities/ColourScheme.ts`
  - Interface ColourScheme con todos los campos de color
  - COLOUR_SCHEMES: Default, Apple, AppleDark, Assassin, Drawn, Drawn2, Google, GoogleNoZoom, Heightmap, Paper, SubtleGrey, UltraLight, Wy
  - getColourScheme(id): retorna esquema con defaults en cascade
  - **Tests:**
    - Cada esquema tiene campos obligatorios
    - Defaults se aplican correctamente

- [ ] **1.4** `domain/entities/BuildingData.ts`
  - Interface BuildingData: id, footprint, height, roofType, materialId, attributes
  - type RoofType = 'flat' | 'gabled' | 'hipped' | 'mansard'
  - Interface AttributeSchema: id, type, displayName, category, generator
  - PREDEFINED_SCHEMAS: floors, residents, manager, ipAddress, securityLevel, buildingCode
  - Generadores deterministas: seededRandom(seed), generateName(seed), generateCoherentIP(seed), generateBuildingCode(seed)
  - **Tests:**
    - Misma seed produce mismo output
    - IPs coherentes (mismo subnet para misma área)
    - Nombres variados

- [ ] **1.5** `domain/geometry/GridStorage.ts`
  - Grid hash para spatial lookup
  - Constructor: worldDimensions, origin, dsep (separation distance)
  - Métodos: addSample(), addPolyline(), addAll(), isValidSample(), getNearbyPoints(), reset()
  - Uso: detectar colisiones entre streamlines
  - **Tests:**
    - isValidSample rechaza puntos cercanos
    - getNearbyPoints retorna puntos en celdas adyacentes
    - Reset limpia el grid

- [ ] **1.6** `domain/Constants.ts`
  - `DRAW_INFLATE_AMOUNT = 1.2`: Factor para extender streamlines 20% más allá de pantalla
  - `MIN_DRAG_DISTANCE = 50`: Distancia mínima para drag de handles
  - `TENSOR_LINE_DIAMETER = 20`: Diámetro de visualización de tensores
  - `TENSOR_SPAWN_SCALE = 0.7`: Factor para spawn de campos tensoriales
  - **Sin tests** - Solo constantes

- [ ] **1.7** `domain/utils/ColorParser.ts`
  - Función `parseCSSColor(cssStr: string): [r: number, g: number, b: number, a: number] | null`
  - Soporta: hex (#fff, #ffffff), rgb(), rgba(), hsl(), hsla(), nombres de colores CSS
  - Basado en css-color-parser-js de Dean McNamee (licencia MIT)
  - **Tests:**
    - parsea hex corto (#fff)
    - parsea hex largo (#ffffff)
    - parsea rgb(255, 0, 0)
    - parsea rgba(255, 0, 0, 0.5)
    - parsea hsl(120, 100%, 50%)
    - parsea nombres de colores ('red', 'blue', 'transparent')
    - retorna null para strings inválidos

---

## Fase 2 — Domain: Geometría Tensorial

- [ ] **2.1** `domain/geometry/BasisField.ts`
  - Enum FieldType: Grid, Radial
  - Clase abstracta BasisField: centre, size, decay, getTensor(), getWeightedTensor()
  - GridBasisField: theta (ángulo), getTensor() retorna tensor constante
  - RadialBasisField: getTensor() tensor basado en dirección al centro
  - **Tests:**
    - Grid con theta=0 produce tensor horizontal
    - Radial center produce tensores radiales
    - Weight se decrementa con distancia

- [ ] **2.2** `domain/geometry/TensorField.ts`
  - Combina múltiples BasisFields
  - Propiedades: parks, sea, river, ignoreRiver, smooth, noiseParams
  - Métodos: addGrid(), addRadial(), reset(), samplePoint()
  - samplePoint: suma ponderada de campos + ruido en parques + global noise
  - Métodos auxiliares: onLand(), inParks(), enableGlobalNoise(), disableGlobalNoise()
  - **Tests:**
    - samplePoint en tierra retorna tensor válido
    - samplePoint en mar retorna Tensor.zero
    - Rnoise aplicado en parques
    - Combinación de campos grid + radial

- [ ] **2.3** `domain/geometry/Integrator.ts`
  - Interface IntegratorParams: dstep
  - Clase abstracta FieldIntegrator: integrate(point, major)
  - EulerIntegrator: integración simple
  - RK4Integrator: integración Runge-Kutta 4
  - **Tests:**
    - Integrador sobre campo constante produce línea recta
    - RK4 más preciso que Euler en campos curvos

---

## Fase 3 — Domain: Streamlines

- [ ] **3.1** `domain/geometry/Streamlines.ts`
  - Interface StreamlineParams: dsep, dtest, dstep, dcirclejoin, dlookahead, joinangle, pathIterations, seedTries, simplifyTolerance, collideEarly
  - Clase StreamlineGenerator
  - Constructor: integrator, origin, worldDimensions, params
  - Propiedades: streamlinesMajor, streamlinesMinor, allStreamlines, allStreamlinesSimple
  - Métodos: createAllStreamlines(), joinDanglingStreamlines(), clearStreamlines()
  - Algoritmo principal:
    1. Buscar semilla válida (isValidSample con dsep)
    2. Integrar hacia adelante y atrás
    3. Detectar colisiones con GridStorage (dtest)
    4. Unir círculos (dcirclejoin)
    5. Unir streamlines que terminan cerca (dlookahead, joinangle)
    6. Simplificar con simplify-js
  - **Tests:**
    - Streamline comienza en punto válido
    - Streamline termina en colisión o borde
    - Same params produce same streamlines (determinismo)

---

## Fase 4 — Domain: Graph y Polígonos

- [ ] **4.1** `domain/geometry/Graph.ts`
  - Clase Node: value (Vector2), segments, neighbors, adj[]
  - Clase Graph
  - Constructor: streamlines, dstep, deleteDangling
  - Uso de isect.bush() para detectar intersecciones
  - Uso de d3.quadtree() para búsqueda espacial de nodos
  - Métodos: getNodesAlongSegment(), fuzzyAddToQuadtree()
  - **Tests:**
    - Intersecciones detectadas en streamlines cruzadas
    - Nodos conectados correctamente
    - dangling nodes removidos si deleteDangling=true

- [ ] **4.2** `domain/geometry/PolygonUtil.ts`
  - Dependencia: jsts, polyk
  - Métodos estáticos:
    - sliceRectangle(origin, dimensions, p1, p2): corta rectángulo con línea
    - lineRectanglePolygonIntersection(origin, dimensions, line): crea polígono del mar
    - calcPolygonArea(polygon): área con shoelace formula
    - subdividePolygon(p, minArea): división recursiva por lado más largo
    - resizeGeometry(geometry, spacing, isPolygon): buffer JSTS
    - averagePoint(polygon): centroide
    - insidePolygon(point, polygon): ray-casting
    - pointInRectangle(point, origin, dimensions): AABB check
  - **Tests:**
    - resizeGeometry shrink reduce área
    - subdividePolygon subdivide hasta minArea
    - insidePolygon detecta puntos correctamente

- [ ] **4.3** `domain/geometry/PolygonFinder.ts`
  - Interface PolygonParams: maxLength, minArea, shrinkSpacing, chanceNoDivide
  - Clase PolygonFinder
  - Constructor: nodes, params, tensorField
  - Propiedades: polygons, shrunkPolygons, dividedPolygons
  - Métodos: findPolygons(), shrink(), divide()
  - Algoritmo findPolygons:
    1. Para cada nodo, caminar hacia la derecha (rightmost neighbor)
    2. Si detecta ciclo → polygon encontrado
    3. Filtrar por agua/parques (onLand, !inParks)
  - Algoritmo shrink:
    1. Para cada polygon: resizeGeometry(-shrinkSpacing)
  - Algoritmo divide:
    1. Para cada polygon: subdividePolygon
  - **Tests:**
    - findPolygons encuentra manzanas en grafo simple
    - shrink reduce tamaño de polígonos
    - divide subdivide edificios

---

## Fase 5 — Domain: WaterGenerator

- [ ] **5.1** `domain/geometry/WaterGenerator.ts`
  - Extiende StreamlineGenerator
  - Interface WaterParams extends StreamlineParams: coastNoise, riverNoise, riverBankSize, riverSize
  - Propiedades: coastline, seaPolygon, riverPolygon, riverSecondaryRoad
  - Métodos: createCoast(), createRiver()
  - Algoritmo createCoast:
    1. Habilitar global noise
    2. Buscar streamline que cruza bordes
    3. Simplificar
    4. lineRectanglePolygonIntersection → seaPolygon
    5. Asignar a tensorField.sea
  - Algoritmo createRiver:
    1. Ignorar mar temporalmente
    2. Buscar streamline que cruza bordes
    3. Expandir (resizeGeometry)
    4. Crear riverPolygon y riverSecondaryRoad
    5. Asignar a tensorField.river
  - **Tests:**
    - createCoast genera polígono del mar válido
    - createRiver genera río que cruza pantalla
    - Coastline tiene ruido

---

## Fase 6 — Application: Services

- [ ] **6.1** `application/services/SeededRandom.ts`
  - Clase SeededRandom
  - Constructor: seed (string o number)
  - Algoritmo: MurmurHash3 para strings, Mulberry32 para PRNG
  - Métodos: next(), nextInt(min, max), nextFloat(), shuffle(array)
  - Propiedad: currentSeed
  - **Tests:**
    - Misma seed produce misma secuencia
    - next() retorna valores en [0, 1)
    - shuffle determinista

- [ ] **6.2** `application/services/AttributeGenerator.ts`
  - Funciones generadoras de atributos:
    - numberRange(min, max): genera número en rango
    - fromList(list): selecciona de lista
    - boolean(probability): genera boolean con probabilidad
    - coherentIp: genera IPs coherentes (mismo subnet por área)
    - randomName: genera nombres
  - AttributeRegistry:
    - Constructor: schemas[]
    - generateAttributes(buildingId, cityName): retorna Record<string, any>
  - **Tests:**
    - Misma seed produce mismo atributo
    - coherentIp genera IPs válidas

- [ ] **6.3** `application/interfaces/IMapGenerator.ts`
  - Interface GenerationParams:
    ```typescript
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
    ```
  - Interface GenerationResult:
    ```typescript
    interface GenerationResult {
      map2D: GeneratedMapData;
      buildings: BuildingData[];
    }
    ```
  - Interface GeneratedMapData:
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
  - Interface ProgressCallback: (phase: string, pct: number) => void
  - Interface StreamlineParams:
    ```typescript
    interface StreamlineParams {
      dsep: number; // Streamline seed separating distance
      dtest: number; // Streamline integration separating distance
      dstep: number; // Step size
      dcirclejoin: number; // How far to look to join circles
      dlookahead: number; // How far to look ahead to join up dangling
      joinangle: number; // Angle to join roads in radians
      pathIterations: number; // Path integration iteration limit (calculated dynamically)
      seedTries: number; // Max failed seeds
      simplifyTolerance: number;
      collideEarly: number; // Chance of early collision 0-1
    }
    ```
  - Interface WaterParams extends StreamlineParams:
    ```typescript
    interface WaterParams extends StreamlineParams {
      coastNoise: { enabled: boolean; size: number; angle: number };
      riverNoise: { enabled: boolean; size: number; angle: number };
      riverBankSize: number;
      riverSize: number;
    }
    ```

- [ ] **6.4** `application/services/MapGenerationService.ts`
  - Implementa IMapGenerator
  - Constructor: recibe AttributeRegistry (opcional, usa PREDEFINED_SCHEMAS por defecto)
  - Constants:
    - `DEFAULT_STREAMLINE_PARAMS`: dsep=20, dtest=15, dstep=1, dcirclejoin=5, dlookahead=40, joinangle=0.1, seedTries=300, simplifyTolerance=0.5, collideEarly=0
    - `DEFAULT_COAST_PARAMS`: pathIterations=10000, simplifyTolerance=10 (extendido)
    - `DEFAULT_MAJOR_ROAD_PARAMS`: dsep=100, dtest=30, dlookahead=200
    - `DEFAULT_MAIN_ROAD_PARAMS`: dsep=400, dtest=200, dlookahead=500
  - Métodos auxiliares:
    - `calculatePathIterations(width, height, dstep): number` → `1.5 * max(width, height) / dstep`
    - `getRecommendedFieldConfig(width, height): TensorFieldConfig[]` → 4 Grids + 1 Radial
    - `applyDrawInflate(params, zoom): void` → ajusta zoom before/after generation
  - Método generate(params, onProgress?): Promise<GenerationResult>
  - Orquestación:
    1. Crear TensorField con seed
    2. Aplicar `DRAW_INFLATE_AMOUNT` para extender viewport
    3. Calcular pathIterations dinámicamente
    4. Añadir campos base (Grid, Radial) según params o recommended
    5. Generar costa (WaterGenerator)
    6. Generar río (opcional)
    7. Generar carreteras principales (Streamlines)
    8. Generar carreteras mayores
    9. Generar calles menores
    10. Construir Graph con intersecciones
    11. Encontrar manzanas (PolygonFinder)
    12. Shrink + divide buildings
    13. Asignar atributos (AttributeRegistry)
    14. Revertir zoom
  - **Tests:**
    - generate() con misma seed produce mismo resultado
    - onProgress llamado en cada fase
    - Buildings generados con atributos
    - calculatePathIterations devuelve valor correcto
    - getRecommendedFieldConfig devuelve 4 grids + 1 radial

---

## Fase 7 — Infrastructure: Adapters

- [ ] **7.1** `infrastructure/adapters/DomainController.ts`
  - **Sin singleton**
  - Constructor: `{ width: number, height: number }`
  - Propiedades: zoom (get/set, rango 0.3-20), origin
  - Métodos:
    - updateDimensions(width, height)
    - pan(delta: Vector2)
    - worldToScreen(v: Vector2): Vector2
    - screenToWorld(v: Vector2): Vector2
    - zoomToWorld(v: Vector2): Vector2
    - zoomToScreen(v: Vector2): Vector2
    - worldDimensions(): Vector2
    - onScreen(v: Vector2): boolean
  - **Tests:**
    - Pan mueve origin
    - Zoom escala correctamente
    - worldToScreen + screenToWorld inversos

- [ ] **7.2** `infrastructure/adapters/CanvasWrapper.ts`
  - **Sin window**
  - Constructor: `canvas: HTMLCanvasElement, containerWidth: number, containerHeight: number`
  - Métodos:
    - updateContainerSize(width, height)
    - drawPolygon(polygon: Vector2[])
    - drawPolyline(line: Vector2[])
    - drawRectangle(x, y, width, height)
    - drawCircle(centre: Vector2, radius: number)
    - clearCanvas()
    - setFillStyle(color: string)
    - setStrokeStyle(color: string)
    - setLineWidth(width: number)
  - **Tests:**
    - drawPolygon dibuja sin errores
    - updateContainerSize redimensiona canvas

- [ ] **7.3** `infrastructure/adapters/DragController.ts`
  - Usa interactjs
  - Constructor: canvas, DomainController
  - Gestiona pan del mapa y drag de handles
  - Emite eventos: onDragStart, onDragMove, onDragEnd
  - **Tests:**
    - Drag mueve origin del DomainController

- [ ] **7.4** `infrastructure/adapters/MapRenderer.ts`
  - Equivalente a DefaultStyle del original
  - Constructor: DomainController, CanvasWrapper, ColourScheme
  - Método draw(data: GeneratedMapData): void
  - Soporta DefaultStyle (canvas normal) y RoughStyle (rough.js, opcional)
  - Dibuja: sea, parks, river, roads (outline + inline), buildings (psedo-3D si zoomBuildings)
  - **Tests:**
    - draw() no lanza errores con datos válidos

- [ ] **7.5** `infrastructure/adapters/BuildingMeshBuilder.ts`
  - Construye THREE.BufferGeometry desde BuildingData
  - Métodos:
    - buildWalls(footprint: Vector2[], height: number): BufferGeometry
    - buildRoof(footprint: Vector2[], type: RoofType): BufferGeometry
    - build(footprint, height, roofType): BufferGeometry
  - Tipos de tejado:
    - flat: tapa superior
    - gabled: cumbrera central
    - hipped: 4 planos
    - mansard: doble pendiente
  - UV mapping: u = perímetro acumulado / perímetro total, v = y / altura
  - Normales: flat shading (per-face)
  - **Tests:**
  - Todos los vértices son válidos (no NaN)
  - Normales ortogonales a sus caras
  - Índices en rango válido

---

## Fase 8 — Infrastructure: Worker

- [ ] **8.1** `infrastructure/workers/mapGenerator.worker.ts`
  - Top-level imports (ES modules)
  - Error handlers: self.onerror, self.onunhandledrejection
  - Protocolo:

    ```typescript
    // Input
    type WorkerInput = { type: 'generate'; params: GenerationParams } | { type: 'cancel' };

    // Output
    type WorkerOutput =
      | { type: 'ready' }
      | { type: 'progress'; phase: string; pct: number }
      | { type: 'done'; map2D: SerializedMapData; buildings: SerializedBuildingData[] }
      | { type: 'error'; message: string };
    ```

  - CRÍTICO: Enviar `{ type: 'ready' }` al final del módulo
  - Serialización: Vector2 → { x, y }
  - **Tests:**
    - Worker responde con 'ready' al cargar
    - generate produce resultado determinista

---

## Fase 9 — Presentation: Hooks y Componentes

- [ ] **9.1** `presentation/hooks/useMapGeneration.ts`
  - Hook que gestiona el worker
  - Estado: `GenerationStatus = { state: 'idle' | 'generating' | 'done' | 'error' }`
  - Retorna: `{ status, generate, cancel }`
  - Manejo de pendientes: Si worker no está ready, guardar params en ref y enviar cuando ready
  - **Tests:**
    - generate() inicia worker
    - status se actualiza con progress
    - cancel() termina worker

- [ ] **9.2** `presentation/components/MapCanvas.tsx`
  - Props: `data: GeneratedMapData, buildings: BuildingData[], onBuildingHover?, onBuildingClick?`
  - Usa: DomainController, CanvasWrapper, DragController, MapRenderer
  - ResizeObserver para ajustar tamaño
  - requestAnimationFrame loop
  - Hover sobre edificio → tooltip con atributos básicos
  - Click → selección que propaga al sidebar
  - **Tests:**
    - Renderiza sin errores con datos
    - Resize no regenera, solo ajusta viewport
    - Zoom (scroll) y pan (drag) funcionan

- [ ] **9.3** `presentation/components/MapSidebar.tsx`
  - Usa Mantine: ScrollArea, Accordion, Text, TextInput, NumberInput, Switch, Button
  - Estructura:
    ```
    ScrollArea w={280}
    └── Stack p="md"
        ├── Accordion "City Data"
        │   ├── Text: población total, densidad, nº edificios
        │   └── Lista de edificios (hover resalta en mapa)
        ├── Accordion "Tensor Field"
        │   ├── TextInput: seed
        │   ├── Button: Apply Changes
        │   ├── Button: Reset / Recommended
        │   ├── Switch: Smooth
        │   └── Switch: Draw Centre
        ├── Accordion "Style"
        │   ├── Select: Colour Scheme
        │   ├── Switch: Zoom Buildings
        │   └── Switch: Orthographic
        └── Accordion "Parks"
            ├── NumberInput: Big Parks count
            ├── NumberInput: Small Parks count
            └── Switch: Cluster Big Parks
    ```
  - Debug mode: campos editables (NumberInput/TextInput por tipo)
  - **Tests:**
    - Renderiza sidebar con datos
    - Click en edificio de lista dispara onBuildingClick

- [ ] **9.4** `presentation/components/MapCanvas3D.tsx`
  - Usa: @react-three/fiber, @react-three/drei
  - Props: `map2D: GeneratedMapData, buildings: BuildingData[]`
  - Scene:
    - PlaneGeometry para tierra (color bgColour o bgColourIn según zoom)
    - ShapeGeometry para seaPolygon (color seaColour)
    - ShapeGeometry para parks (color grassColour)
    - BuildingMeshBuilder para cada edificio con MeshStandardMaterial
    - AmbientLight + DirectionalLight con sombras
    - OrbitControls
  - **Tests:**
    - Renderiza scene sin errores
    - Edificios tienen geometría válida

---

## Fase 10 — Integration

- [ ] **10.1** `infrastructure/stores/citiesStore.ts`
  - Zustand store
  - State:
    ```typescript
    interface CitiesStore {
      seed: string;
      viewMode: '2d' | '3d';
      debugMode: boolean;
      selectedBuildingId: string | null;
      generationVersion: number;
      // Opciones de generación
      tensorFields: TensorFieldConfig[];
      coastline: CoastlineConfig;
      river: RiverConfig;
      roads: RoadsConfig;
      buildings: BuildingsConfig;
    }
    ```
  - Actions: setSeed, setViewMode, setDebugMode, setSelectedBuildingId, applyChanges()
  - **Tests:**
    - Store persiste entre renders
    - applyChanges incrementa generationVersion

- [ ] **10.2** `integration/CitiesAppMenuBar.tsx`
  - Usa Mantine: Group, TextInput, Button, SegmentedControl, Switch
  - Estructura:
    ```tsx
    <Group>
      <TextInput placeholder="City seed" value={seed} onChange={...} onKeyDown={enter → generate} />
      <Button size="xs" onClick={generate}>Generate</Button>
      <SegmentedControl data={['2d', '3d']} value={viewMode} onChange={...} />
      <Switch label="Debug" checked={debugMode} onChange={...} />
    </Group>
    ```
  - **Tests:**
    - Enter en TextInput dispara generate
    - Button dispara generate

- [ ] **10.3** `integration/CitiesApp.tsx`
  - Componente principal que recibe WindowContentProps de fde-core
  - Usa: useMapGeneration, useCitiesStore
  - Estructura:
    ```tsx
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{ flex: 1, position: 'relative' }}>
        {status.state === 'generating' && (
          <Overlay center>
            <Stack align="center">
              <Text size="sm">{status.phase}</Text>
              <Progress value={status.pct * 100} w={200} animated />
            </Stack>
          </Overlay>
        )}
        {status.state === 'done' && viewMode === '2d' && (
          <MapCanvas data={status.map2D} buildings={status.buildings} />
        )}
        {status.state === 'done' && viewMode === '3d' && (
          <MapCanvas3D map2D={status.map2D} buildings={status.buildings} />
        )}
      </div>
      <MapSidebar status={status} debugMode={debugMode} onParamsChange={...} />
    </div>
    ```
  - useEffect: generate({ seed: 'default-city' }) on mount
  - useEffect: observar generationVersion y regenerate cuando cambie
  - **Tests:**
    - Renderiza Progress durante generación
    - Muestra MapCanvas o MapCanvas3D según viewMode

- [ ] **10.4** `integration/registerCitiesApp.ts`
  - Función: `registerCitiesApp(options?: CitiesAppOptions): void`
  - Registra app en useCustomAppStore
  - Opciones: appId, appName, fcIcon, defaultWidth, defaultHeight
  - **Tests:**
    - registerCitiesApp registra en store

- [ ] **10.5** `src/index.ts`
  - Exports públicos:
    ```typescript
    export { registerCitiesApp } from './integration/registerCitiesApp';
    export { CitiesApp } from './integration/CitiesApp';
    export { CityMap } from './presentation/components/MapCanvas';
    export { BuildingViewer } from './presentation/components/BuildingViewer';
    export { BuildingTooltip } from './presentation/components/BuildingTooltip';
    export { CityGenerator } from './application/services/MapGenerationService';
    export { AttributeRegistry, PREDEFINED_SCHEMAS } from './domain/entities/BuildingData';
    export { CityEventEmitter } from './application/services/CityEventEmitter';
    export type {
      GenerationParams,
      GenerationResult,
      BuildingData,
      ColourScheme,
    } from './domain/entities';
    ```

---

## Fase 11 — Tests y Calidad

- [ ] **11.1** Verificar `bun run typecheck` pasa sin errores
- [ ] **11.2** Verificar `bun run lint` pasa sin errores
- [ ] **11.3** Todos los tests unitarios pasan: `bun run test`
- [ ] **11.4** Tests de integración:
  - Generación determinista: misma seed = mismo resultado
  - Worker envía ready antes de aceptar work
  - Resize no regenera mapa
  - Vista 2D funciona
  - Vista 3D funciona (si Three.js disponible)
- [ ] **11.5** Tests de UI:
  - Sidebar muestra atributos de edificios
  - Click en edificio actualiza selectedBuildingId
  - Hover en edificio muestra tooltip
  - Cambio de seed regenera mapa
  - Debug mode permite editar atributos

---

## Fase 12 — Documentación

- [ ] **12.1** Actualizar `docs/cities/architecture.md`
- [ ] **12.2** Actualizar `docs/cities/react-architecture.md`
- [ ] **12.3** Actualizar `docs/cities/worker.md`
- [ ] **12.4** Actualizar README de `packages/cities`

---

## Checklist Final

- [ ] `bun run typecheck` sin errores
- [ ] `bun run lint` limpio
- [ ] `bun run test` pasa todos los tests
- [ ] Worker envía `{ type: 'ready' }` antes de procesar
- [ ] Determinismo: misma seed produce misma ciudad
- [ ] Vista 2D funciona (Canvas)
- [ ] Vista 3D funciona (Three.js)
- [ ] Sidebar muestra atributos dinámicos
- [ ] Debug mode permite edición en caliente
- [ ] Integración con desktop: `registerCitiesApp()` funciona

---

## Notas de Implementación

### Determinismo

Todo debe ser determinista. La seed del PRNG se compone:

```typescript
const seed = `${cityName}-${buildingId}-${attributeId}`;
const value = seededRandom(murmurHash3(seed));
```

### Worker Protocol

```typescript
// CRÍTICO: Worker debe enviar ready
self.postMessage({ type: 'ready' });

// Main thread debe esperar ready
worker.onmessage = e => {
  if (e.data.type === 'ready') {
    workerReadyRef.current = true;
  }
};
```

### Sin Singleton

```typescript
// ❌ Mal
class DomainController {
  private static instance: DomainController;
  static getInstance(): DomainController { ... }
}

// ✅ Bien
class DomainController {
  constructor(private width: number, private height: number) {}
}
```

### Sin window

```typescript
// ❌ Mal
window.addEventListener('resize', ...);

// ✅ Bien
containerResizeObserver.observe(container);
```

### DRAW_INFLATE_AMOUNT

El original usa `DRAW_INFLATE_AMOUNT = 1.2` para extender el viewport un 20% más allá de los bordes. Esto permite que los edificios lleguen hasta el borde de la pantalla.

```typescript
// Antes de generar
const inflatedZoom = zoom / DRAW_INFLATE_AMOUNT;

// Después de generar
const normalZoom = zoom * DRAW_INFLATE_AMOUNT;
```

### pathIterations Dinámico

El número de iteraciones se calcula dinámicamente basado en el tamaño de pantalla:

```typescript
function calculatePathIterations(width: number, height: number, dstep: number): number {
  const max = 1.5 * Math.max(width, height);
  return Math.ceil(max / dstep);
}
```

### Configuración por Defecto (Recommended)

4 Grids + 1 Radial, posicionados en cuadrícula:

```typescript
function getRecommendedFields(width: number, height: number): BasisField[] {
  const scale = 0.7; // TENSOR_SPAWN_SCALE
  const size = { x: width * scale, y: height * scale };
  const offset = {
    x: (width * (1 - scale)) / 2,
    y: (height * (1 - scale)) / 2,
  };

  return [
    new GridBasisField({ x: offset.x, y: offset.y }, size, randomDecay(), randomAngle()),
    new GridBasisField(
      { x: offset.x + size.x, y: offset.y + size.y },
      size,
      randomDecay(),
      randomAngle(),
    ),
    new GridBasisField({ x: offset.x + size.x, y: offset.y }, size, randomDecay(), randomAngle()),
    new GridBasisField({ x: offset.x, y: offset.y + size.y }, size, randomDecay(), randomAngle()),
    new RadialBasisField(randomLocation(), randomSize(), randomDecay()),
  ];
}
```

---

## Librerías Consideradas

### Vector2 / Matemáticas

| Librería                  | Decisión | Razón                                                            |
| ------------------------- | -------- | ---------------------------------------------------------------- |
| `gl-matrix`               | ❌ No    | Overkill para solo Vector2, añade dependencia innecesaria        |
| `Victor.js`               | ❌ No    | API fluida no aporta valor, añade dependencia                    |
| `pex-math`                | ❌ No    | Similar, sin beneficio claro                                     |
| **Implementación propia** | ✅ Sí    | ~150 líneas, control total sobre inmutabilidad, sin dependencias |

### Geometría / Polígonos

| Librería      | Decisión | Razón                                                          |
| ------------- | -------- | -------------------------------------------------------------- |
| `jsts`        | ✅ Sí    | Operaciones geométricas robustas (buffer, intersection, union) |
| `polyk`       | ✅ Sí    | Slicing de polígonos, necesario para subdivide                 |
| `simplify-js` | ✅ Sí    | Simplificación de polilíneas, reduce puntos                    |
| `d3-quadtree` | ✅ Sí    | Búsqueda espacial acelerada para nodos del grafo               |
| `isect`       | ✅ Sí    | Detección de intersecciones de segmentos                       |

### Ruido / Procedural

| Librería                  | Decisión | Razón                                                    |
| ------------------------- | -------- | -------------------------------------------------------- |
| `simplex-noise`           | ✅ Sí    | Ruido Simplex para costa/río, PRNG determinista con seed |
| `alea` (en simplex-noise) | ✅ Sí    | PRNG determinista incluido en simplex-noise              |

### Interacción

| Librería     | Decisión | Razón                                                    |
| ------------ | -------- | -------------------------------------------------------- |
| `interactjs` | ✅ Sí    | Pan/zoom del mapa, drag de handles de campos tensoriales |

### Renderizado

| Librería   | Decisión    | Razón                                                           |
| ---------- | ----------- | --------------------------------------------------------------- |
| `rough.js` | ⚠️ Opcional | Estilo "drawn" hand-drawn, añadir como peer dependency opcional |

---

## Referencias

- **MapGenerator Original:** `/home/francisque/repos/fran-desktop/MapGenerator/`
- **Documentación:** `docs/cities/idea.md`, `docs/cities/architecture.md`, `docs/cities/react-architecture.md`
- **Programming Rules:** `~/.claude/programming_rules.md`
- **ACTION_PLAN Original:** Este archivo

---

## Historial de Cambios

| Fecha      | Fase | Descripción                                                        |
| ---------- | ---- | ------------------------------------------------------------------ |
| 2026-04-10 | Plan | Plan completo creado                                               |
| 2026-04-10 | Plan | Añadidos componentes faltantes: Constants.ts, ColorParser.ts       |
| 2026-04-10 | Plan | Añadidos parámetros dinámicos: pathIterations, DRAW_INFLATE_AMOUNT |
| 2026-04-10 | Plan | Añadida configuración por defecto: 4 Grids + 1 Radial              |
| 2026-04-10 | Plan | Añadida tabla de librerías consideradas                            |
