/**
 * Infrastructure Adapters - Export barrel
 */

export { DomainController } from './DomainController';
export { CanvasWrapper } from './CanvasWrapper';
export { CanvasRenderer } from './CanvasRenderer';
export { DebugRenderer, DEFAULT_DEBUG_OPTIONS } from './DebugRenderer';
export type { DebugRenderOptions } from './DebugRenderer';

// Three.js Geometry Adapters
export {
  createTerrainGeometry,
  createTerrainGeometryFromWorld,
  createBuildingGeometry,
  createRoadRibbonGeometry,
  createRoadGeometries,
} from './GeometryFactory';
export type {
  BuildingGeometryParams,
  RoadRibbonParams,
  RoadGeometryParams,
} from './GeometryFactory';

// Road Ribbon Builder
export {
  RoadRibbonBuilder,
  buildRoadGeometries,
  DEFAULT_ROAD_WIDTHS,
} from './RoadRibbonBuilder';
export type { RoadType, RoadRibbonConfig, RoadRibbonResult } from './RoadRibbonBuilder';
