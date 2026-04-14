# Plan de Acción — Cities Package

## Contexto

El paquete `packages/cities` tiene generación procedural completa y un renderizado 2D sólido. El objetivo es cerrar los gaps en cuatro áreas: renderizado 3D (solo edificios ahora), UX del sidebar, cobertura de tests, y robustez arquitectural.

---

## Fase 1 — Renderizado 3D completo

- [ ] 1.1 Helpers de geometría 3D (`MapMeshBuilder.ts` con `buildRoadMesh`, `buildPolygonMesh`, `buildRiverMesh`)
- [ ] 1.2 Escena 3D ampliada (roads, water, parks, selección/hover visual)
- [ ] 1.3 Test (`MapMeshBuilder.test.ts`)

---

## Fase 2 — UX Sidebar

- [ ] 2.1 Historial de seeds (store + `GenerationHistory.tsx`)
- [ ] 2.2 Vista previa de barrios (`NeighborhoodList.tsx` + highlight runtime)
- [ ] 2.3 Tests (`GenerationHistory.test.tsx`, `NeighborhoodList.test.tsx`)

---

## Fase 2 — UX Sidebar

- [ ] 2.1 Historial de seeds (store + `GenerationHistory.tsx`)
- [ ] 2.2 Vista previa de barrios (`NeighborhoodList.tsx` + highlight runtime)
- [ ] 2.3 Tests (`GenerationHistory.test.tsx`, `NeighborhoodList.test.tsx`)

---

## Fase 3 — Tests y arquitectura

- [ ] 3.1 Fix RiverParks pre-existing (mock jsts en setup.ts)
- [ ] 3.2 Worker cancellation con AbortController
- [ ] 3.3 Tests de componentes 3D (`MapCanvas3D.test.tsx`, `BuildingMeshBuilder.test.ts`)
- [ ] 3.4 Validación de params en worker (`sanitizeGenerationParams`)

---

## Fase 4 — Coordenadas geográficas y posición del sol

- [ ] 4.1 Coordenadas geográficas (generación, store, sidebar, canvas 2D)
- [ ] 4.2 Posición del sol y sombras (store, UI, canvas 2D, canvas 3D, fix HUD 3D)

---

## Archivos a crear/modificar

| Archivo                                                          | Acción                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| `infrastructure/adapters/MapMeshBuilder.ts`                      | Crear                                                               |
| `infrastructure/adapters/MapMeshBuilder.test.ts`                 | Crear                                                               |
| `presentation/components/MapCanvas3D/MapCanvas3D.tsx`            | Modificar (Fase 1)                                                  |
| `presentation/components/MapCanvas3D/MapCanvas3D.test.tsx`       | Crear                                                               |
| `infrastructure/stores/citiesStore.ts`                           | Modificar (history, highlightNeighborhood)                          |
| `presentation/components/InfoSidebar/GenerationHistory.tsx`      | Crear                                                               |
| `presentation/components/InfoSidebar/GenerationHistory.test.tsx` | Crear                                                               |
| `presentation/components/InfoSidebar/NeighborhoodList.tsx`       | Crear                                                               |
| `presentation/components/InfoSidebar/NeighborhoodList.test.tsx`  | Crear                                                               |
| `presentation/components/InfoSidebar/InfoSidebar.tsx`            | Modificar (añadir secciones)                                        |
| `test/setup.ts`                                                  | Modificar (mock jsts)                                               |
| `application/interfaces/IMapGenerator.ts`                        | Modificar (signal en GenerationParams)                              |
| `application/services/MapGenerationService.ts`                   | Modificar (AbortSignal checks)                                      |
| `domain/types/Serialization.ts`                                  | Modificar (sanitizeGenerationParams)                                |
| `infrastructure/workers/mapGenerator.worker.ts`                  | Modificar (cancellation)                                            |
| `infrastructure/workers/MapGenerationWorkerProxy.ts`             | Modificar (signal pass-through)                                     |
| `presentation/hooks/useMapGeneration.ts`                         | Modificar (signal a worker y fallback)                              |
| `application/services/GeoCoordinates.ts`                         | Crear                                                               |
| `application/services/GeoCoordinates.test.ts`                    | Crear                                                               |
| `infrastructure/stores/citiesStore.ts`                           | Modificar (+ coords, sunAngle, sunElevation, history, neighborhood) |
| `presentation/components/InfoSidebar/SunControls.tsx`            | Crear                                                               |
| `presentation/components/InfoSidebar/SunControls.test.tsx`       | Crear                                                               |
| `presentation/components/InfoSidebar/InfoSidebar.tsx`            | Modificar (+ Location, SunControls, History, Neighborhoods)         |
| `infrastructure/adapters/CanvasRenderer.ts`                      | Modificar (sun direction en sides + shadow polygon)                 |

---

## Orden de ejecución

1. **Fase 3.4** — sanitize params (pequeña, de seguridad)
2. **Fase 3.1** — fix RiverParks (base de tests limpia)
3. **Fase 4.1** — coordenadas geográficas (store + sidebar + frame)
4. **Fase 4.2** — sol y sombras (2D + 3D)
5. **Fase 1** — 3D completo (roads, water, parks, selection/hover)
6. **Fase 3.2** — AbortController cancellation
7. **Fase 2** — Sidebar UX (historial + barrios)
8. **Fase 3.3** — tests 3D (cuando los componentes están estables)

---

## Verificación

- `bun run test` pasa con 0 fallos (incluyendo los 3 RiverParks arreglados)
- Generar ciudad → coordenadas en sidebar y en esquinas del frame 2D
- Editar lat/lon manualmente → coords se actualizan, badge "override" visible
- Mover AngleSlider → sombras 2D rotan en tiempo real
- Cambiar a vista 3D → luz direccional se mueve con el slider
- Cambiar elevación → sombras más largas/cortas en ambas vistas
- 3D: carreteras, agua, parques visibles junto a edificios
- Hover edificio → highlight sutil; click → highlight fuerte
- Generar 3 ciudades → historial en sidebar con timestamps
- Hover sobre barrio → edificios resaltados en el canvas
- Cancel durante generación → se detiene limpiamente sin error en UI
