/**
 * @fde-desktop/cities
 *
 * Procedural city generator for FDE Desktop
 *
 * @example
 * ```typescript
 * import { MapGenerationService } from '@fde-desktop/cities';
 *
 * // Generate a city programmatically
 * const service = new MapGenerationService();
 * const result = await service.generate({ seed: 'Tokyo', width: 800, height: 600 });
 * ```
 */

// Integration with desktop - registry only (components loaded via lazy imports)
export { getCitiesAppRegistry, CitiesAppEntry } from './Integration';

// Domain entities - Types only
export type {
  Building,
  RoofType,
  SecurityLevel,
  NeighborhoodStyle,
  BuildingAttributes,
  SerializedBuilding,
} from './Domain/Entities/Building';

// Domain entities - Runtime functions
export { createBuilding, serializeBuilding, deserializeBuilding } from './Domain/Entities/Building';

export type { RegionalProfile } from './Domain/Entities/RegionalProfile';

export { REGIONAL_PROFILES, getProfile, getProfileIds } from './Domain/Entities/RegionalProfile';

export type { ColourScheme } from './Domain/Entities/ColourScheme';

export { COLOUR_SCHEMES, getColourScheme, applyDefaults } from './Domain/Entities/ColourScheme';

export { Tensor } from './Domain/Entities/Tensor';
export type { Tensor as TensorType } from './Domain/Entities/Tensor';

// Domain geometry (avoiding Zone conflict)
export { TensorField, DEFAULT_NOISE_PARAMS } from './Domain/Geometry/TensorField';
export type { NoiseParams } from './Domain/Geometry/TensorField';
export { GridBasisField, RadialBasisField, BasisField } from './Domain/Geometry/BasisField';
export type { FieldType } from './Domain/Geometry/BasisField';
export { GridStorage } from './Domain/Geometry/GridStorage';
export { StreamlineGenerator } from './Domain/Geometry/Streamlines';
export { Graph, Node } from './Domain/Geometry/Graph';
export type { Node as NodeType } from './Domain/Geometry/Graph';
export { PolygonFinder } from './Domain/Geometry/PolygonFinder';
export { WaterGenerator } from './Domain/Geometry/WaterGenerator';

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
} from './Domain/Constants';

export type { GenerationPhase as CitiesGenerationPhase } from './Domain/Constants';

// Application services
export { MapGenerationService } from './Application/UseCases/MapGenerationService';
export { SeededRandom } from './Application/UseCases/SeededRandom';
export {
  AttributeRegistry,
  PREDEFINED_SCHEMAS,
  type AttributeSchema,
} from './Application/UseCases/AttributeGenerator';

// Application interfaces
export type {
  GenerationParams,
  GenerationResult,
  GeneratedMapData,
  GeneratedRoads,
  ProgressCallback,
  IMapGenerator,
  GenerationPhase,
} from './Application/Ports/IMapGenerator';

// Infrastructure adapters
export { DomainController } from './Infrastructure/Adapters/DomainController';
export { CanvasWrapper } from './Infrastructure/Adapters/CanvasWrapper';
export { CanvasRenderer } from './Infrastructure/Adapters/CanvasRenderer';
export { DebugRenderer, DEFAULT_DEBUG_OPTIONS } from './Infrastructure/Adapters/DebugRenderer';
export type { DebugRenderOptions } from './Infrastructure/Adapters/DebugRenderer';
export { BuildingMeshBuilder } from './Infrastructure/Adapters/BuildingMeshBuilder';

// Infrastructure stores
export { useCitiesStore } from './Infrastructure/Stores/citiesStore';
export type {
  CitiesState,
  CitiesActions,
  GenerationState,
} from './Infrastructure/Stores/citiesStore';

// Presentation hooks
export { useMapGeneration } from './Presentation/Hooks/useMapGeneration';
export type { UseMapGenerationReturn } from './Presentation/Hooks/useMapGeneration';

// Presentation components
export { ProgressOverlay } from './Presentation/Components/ProgressOverlay/ProgressOverlay';
export { InfoSidebar } from './Presentation/Components/InfoSidebar/InfoSidebar';
export { BuildingInfo } from './Presentation/Components/InfoSidebar/BuildingInfo';
export { MapCanvas } from './Presentation/Components/MapCanvas/MapCanvas';
