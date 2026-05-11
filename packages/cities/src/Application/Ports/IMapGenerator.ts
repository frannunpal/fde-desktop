/**
 * IMapGenerator - Interface for map generation
 *
 * Defines the contract for the map generation service.
 *
 * @see ACTION_PLAN.md - Fase 6
 */

import { Vector2 } from 'three';
import type { Building } from '../../Domain/Entities/Building';
import type { TensorField } from '../../Domain/Geometry/TensorField';
import type { StreamlineParams } from '../../Domain/Geometry';

/**
 * Tensor field configuration
 */
export interface TensorFieldConfig {
  type: 'grid' | 'radial';
  centre: { x: number; y: number };
  size: number;
  decay: number;
  theta?: number; // For grid fields
}

/**
 * Coastline configuration
 */
export interface CoastlineConfig {
  enabled: boolean;
  noise: {
    enabled: boolean;
    size: number;
    angle: number;
  };
}

/**
 * River configuration
 */
export interface RiverConfig {
  enabled: boolean;
  noise: {
    enabled: boolean;
    size: number;
    angle: number;
  };
  bankSize: number;
  size: number;
}

/**
 * Roads configuration
 */
export interface RoadsConfig {
  main?: Partial<StreamlineParams>;
  major?: Partial<StreamlineParams>;
  minor?: Partial<StreamlineParams>;
}

/**
 * Buildings configuration
 */
export interface BuildingsConfig {
  maxLength?: number;
  minArea?: number;
  shrinkSpacing?: number;
  chanceNoDivide?: number;
  /** Maximum subdivision depth (prevents memory explosion, default: 4) */
  maxDivisions?: number;
}

/**
 * Parks configuration
 */
export interface ParksConfig {
  /** Enable park generation */
  enabled?: boolean;
  /** Number of big parks (generated before minor roads) */
  numBigParks?: number;
  /** Number of small parks (generated after minor roads) */
  numSmallParks?: number;
  /** Cluster adjacent big parks together */
  clusterBigParks?: boolean;
  /** Minimum area for a park */
  minParkArea?: number;
}

/**
 * Generation parameters
 */
export interface GenerationParams {
  /** Seed for deterministic generation (city name) */
  seed: string;
  /** World width */
  width: number;
  /** World height */
  height: number;
  /** Custom tensor field configs */
  tensorFields?: TensorFieldConfig[];
  /** Coastline settings */
  coastline?: CoastlineConfig;
  /** River settings */
  river?: RiverConfig;
  /** Roads settings */
  roads?: RoadsConfig;
  /** Buildings settings */
  buildings?: BuildingsConfig;
  /** Parks settings */
  parks?: ParksConfig;
  /** AbortSignal for cancellation */
  signal?: AbortSignal;
}

/**
 * Generated roads data
 */
export interface GeneratedRoads {
  main: Vector2[][];
  major: Vector2[][];
  minor: Vector2[][];
}

/**
 * Generated map data
 */
export interface GeneratedMapData {
  roads: GeneratedRoads;
  coastline: Vector2[];
  seaPolygon: Vector2[];
  riverPolygon: Vector2[];
  /** Roads that run along the coastline */
  coastlineRoads: Vector2[][];
  /** Road running along the secondary bank of the river */
  secondaryRiver: Vector2[];
  parks: Vector2[][];
}

/**
 * Generation result
 */
export interface GenerationResult {
  map2D: GeneratedMapData;
  buildings: Building[];
}

/**
 * Generation phase for progress tracking
 */
export type GenerationPhase =
  | 'initializing'
  | 'tensor-field'
  | 'coastline'
  | 'river'
  | 'main-roads'
  | 'major-roads'
  | 'big-parks'
  | 'minor-roads'
  | 'small-parks'
  | 'intersections'
  | 'blocks'
  | 'shrink'
  | 'divide'
  | 'buildings'
  | 'attributes'
  | 'complete';

/**
 * Progress callback type
 */
export type ProgressCallback = (phase: GenerationPhase, progress: number) => void;

/**
 * Interface for map generators
 */
export interface IMapGenerator {
  /**
   * Generate a complete city map
   */
  generate(params: GenerationParams, onProgress?: ProgressCallback): Promise<GenerationResult>;

  /**
   * Get the tensor field used (for debug view)
   */
  getTensorField(): TensorField | null;
}
