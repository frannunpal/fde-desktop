/**
 * Shared types for 3D scene properties.
 * Used to group related Theatre-editable values into typed interfaces.
 */

// Re-export from scene3d.ts
export type {
  DayPhase,
  AtmosphereParams,
  WindowLightPattern,
  CanvasCoordinate,
  WorldCoordinate,
  SceneBounds,
  BuildingInstance,
  RoadRibbon,
  AtmospherePreset,
} from './scene3d';

export type { ViewState } from './viewState';

/** Z positions for each terrain layer (prevents z-fighting) */
export interface ZLevels {
  ground: number;
  parks: number;
  sea: number;
  river: number;
  minorRoads: number;
  majorRoads: number;
  mainRoads: number;
  buildingsOffset: number;
}

/** Road ribbon widths for 3D rendering (world units) */
export interface RoadWidths {
  main: number;
  major: number;
  minor: number;
}

/** PBR material properties for terrain meshes (roughness + metalness per surface) */
export interface TerrainMaterialProps {
  seaRoughness: number;
  seaMetalness: number;
  parksRoughness: number;
  parksMetalness: number;
  riverRoughness: number;
  riverMetalness: number;
  roadRoughness: number;
  roadMetalness: number;
}
