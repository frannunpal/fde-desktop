/**
 * Presentation hooks exports
 */

export { useMapGeneration } from './useMapGeneration';
export type { UseMapGenerationReturn } from './useMapGeneration';

export { useCanvasInteraction } from './useCanvasInteraction';

// 3D Scene Hooks
export { useSceneCoordinator } from './useSceneCoordinator';
export type { UseSceneCoordinatorReturn } from './useSceneCoordinator';

export { useSceneData3D, useTerrainWithZLevels, useRoadsWithMetadata } from './useSceneData3D';
export type { UseSceneData3DReturn, TerrainLayer3D, Roads3D } from './useSceneData3D';

// UI Interactions
export { useCitiesInteractions } from './useCitiesInteractions';
export type { BuildingInteractionHandlers } from './useCitiesInteractions';

// Day/Night Cycle
export {
  useDayNightCycle,
  getDayPhaseFromTime,
  isNightTime,
  isSunBelowHorizon,
} from './useDayNightCycle';
export type { UseDayNightCycleReturn } from './useDayNightCycle';
