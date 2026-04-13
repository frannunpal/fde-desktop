/**
 * @fde-desktop/cities
 *
 * Procedural city generator for FDE Desktop
 *
 * @example
 * ```typescript
 * import { registerCitiesApp, MapGenerationService } from '@fde-desktop/cities';
 *
 * // Register the app in the desktop
 * registerCitiesApp();
 *
 * // Or use programmatically
 * const service = new MapGenerationService();
 * const result = await service.generate({ seed: 'Tokyo', width: 800, height: 600 });
 * ```
 */

// Integration with desktop
export { CitiesApp, CitiesAppMenuBar, registerCitiesApp, CitiesAppEntry } from './integration';

// Domain entities - Types only
export type {
  Building,
  RoofType,
  SecurityLevel,
  NeighborhoodStyle,
  BuildingAttributes,
  SerializedBuilding,
} from './domain/entities/Building';

// Domain entities - Runtime functions
export {
  createBuilding,
  serializeBuilding,
  deserializeBuilding,
} from './domain/entities/Building';

export type {
  RegionalProfile,
} from './domain/entities/RegionalProfile';

export {
  REGIONAL_PROFILES,
  getProfile,
  getProfileIds,
} from './domain/entities/RegionalProfile';

export type {
  ColourScheme,
} from './domain/entities/ColourScheme';

export {
  COLOUR_SCHEMES,
  getColourScheme,
  applyDefaults,
} from './domain/entities/ColourScheme';

export { Tensor } from './domain/entities/Tensor';
export type { Tensor as TensorType } from './domain/entities/Tensor';

// Domain geometry (avoiding Zone conflict)
export { TensorField, DEFAULT_NOISE_PARAMS } from './domain/geometry/TensorField';
export type { NoiseParams } from './domain/geometry/TensorField';
export { GridBasisField, RadialBasisField, BasisField } from './domain/geometry/BasisField';
export type { FieldType } from './domain/geometry/BasisField';
export { GridStorage } from './domain/geometry/GridStorage';
export { StreamlineGenerator } from './domain/geometry/Streamlines';
export { Graph, Node } from './domain/geometry/Graph';
export type { Node as NodeType } from './domain/geometry/Graph';
export { PolygonFinder } from './domain/geometry/PolygonFinder';
export { WaterGenerator } from './domain/geometry/WaterGenerator';

// Domain constants (avoiding GenerationPhase conflict)
export {
  DRAW_INFLATE_AMOUNT,
  MIN_DRAG_DISTANCE,
  TENSOR_LINE_DIAMETER,
  TENSOR_SPAWN_SCALE,
  DEFAULT_STREAMLINE_PARAMS,
  DEFAULT_WATER_PARAMS,
  DEFAULT_ROAD_PARAMS,
  DEFAULT_BUILDING_PARAMS,
  ZOOM_LIMITS,
  DEFAULT_WORLD_DIMENSIONS,
} from './domain/constants';

export type { GenerationPhase as CitiesGenerationPhase } from './domain/constants';

// Application services
export { MapGenerationService } from './application/services/MapGenerationService';
export { SeededRandom } from './application/services/SeededRandom';
export {
  AttributeRegistry,
  PREDEFINED_SCHEMAS,
  type AttributeSchema,
} from './application/services/AttributeGenerator';

// Application interfaces
export type {
  GenerationParams,
  GenerationResult,
  GeneratedMapData,
  GeneratedRoads,
  ProgressCallback,
  IMapGenerator,
  GenerationPhase,
} from './application/interfaces/IMapGenerator';

// Infrastructure adapters
export { DomainController } from './infrastructure/adapters/DomainController';
export { CanvasWrapper } from './infrastructure/adapters/CanvasWrapper';
export { CanvasRenderer } from './infrastructure/adapters/CanvasRenderer';
export {
  DebugRenderer,
  DEFAULT_DEBUG_OPTIONS,
} from './infrastructure/adapters/DebugRenderer';
export type { DebugRenderOptions } from './infrastructure/adapters/DebugRenderer';
export { BuildingMeshBuilder } from './infrastructure/adapters/BuildingMeshBuilder';

// Infrastructure stores
export { useCitiesStore } from './infrastructure/stores/citiesStore';
export type { CitiesState, CitiesActions, GenerationState } from './infrastructure/stores/citiesStore';

// Presentation hooks
export { useMapGeneration } from './presentation/hooks/useMapGeneration';
export type { UseMapGenerationReturn } from './presentation/hooks/useMapGeneration';

// Presentation components
export { ProgressOverlay } from './presentation/components/ProgressOverlay/ProgressOverlay';
export { InfoSidebar } from './presentation/components/InfoSidebar/InfoSidebar';
export { BuildingInfo } from './presentation/components/InfoSidebar/BuildingInfo';
export { MapCanvas } from './presentation/components/MapCanvas/MapCanvas';