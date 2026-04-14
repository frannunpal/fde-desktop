/**
 * Serialization utilities for Web Worker communication
 *
 * THREE.Vector2 instances cannot be transferred via postMessage.
 * These utilities convert Vector2 to/from plain arrays for zero-copy transfer.
 */

import { Vector2 } from 'three';

/**
 * Plain point representation (serializable)
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * Serialized path (array of points)
 */
export type SerializedPath = Point2D[];

/**
 * Serialized paths (array of paths) - for roads, polygons, etc.
 */
export type SerializedPaths = SerializedPath[];

/**
 * Shape data for Float64Array transfer
 */
export interface ShapeData {
  /** Flat array of coordinates [x1,y1, x2,y2, ...] */
  data: Float64Array;
  /** Lengths of each path for reconstruction */
  lengths: number[];
}

/**
 * Full serialized generation result (for worker transfer)
 */
export interface SerializedGenerationResult {
  map2D: {
    roads: {
      main: ShapeData;
      major: ShapeData;
      minor: ShapeData;
    };
    coastline: ShapeData;
    seaPolygon: ShapeData;
    riverPolygon: ShapeData;
    coastlineRoads: ShapeData;
    secondaryRiver: ShapeData;
    parks: ShapeData;
  };
  buildings: Array<{
    id: string;
    footprint: ShapeData;
    height: number;
    roofType: string;
    attributes: {
      residents: number;
      manager: string;
      ipAddress: string;
      securityLevel: string;
      buildingCode: string;
      neighborhoodId: string;
    };
  }>;
}

// ============ Vector2 Serialization ============

/**
 * Convert a single Vector2 to Point2D
 */
export function vectorToPoint(v: Vector2): Point2D {
  return { x: v.x, y: v.y };
}

/**
 * Convert Point2D to Vector2
 */
export function pointToVector(p: Point2D): Vector2 {
  return new Vector2(p.x, p.y);
}

/**
 * Convert Vector2 array to Point2D array
 */
export function vectorsToPoints(arr: Vector2[]): Point2D[] {
  return arr.map(vectorToPoint);
}

/**
 * Convert Point2D array to Vector2 array
 */
export function pointsToVectors(arr: Point2D[]): Vector2[] {
  return arr.map(pointToVector);
}

// ============ Float64Array Serialization (Zero-copy transferable) ============

/**
 * Serialize Vector2[][] to Float64Array with lengths
 * Uses Float64Array which is transferable (zero-copy)
 */
export function serializePaths(paths: Vector2[][]): ShapeData {
  const lengths = paths.map(p => p.length);
  const total = lengths.reduce((sum, len) => sum + len, 0);
  const data = new Float64Array(total * 2);

  let offset = 0;
  for (const path of paths) {
    for (const v of path) {
      data[offset++] = v.x;
      data[offset++] = v.y;
    }
  }

  return { data, lengths };
}

/**
 * Deserialize Float64Array back to Vector2[][]
 */
export function deserializePaths(shapeData: ShapeData): Vector2[][] {
  const { data, lengths } = shapeData;
  const result: Vector2[][] = [];
  let offset = 0;

  for (const len of lengths) {
    const path: Vector2[] = [];
    for (let i = 0; i < len; i++) {
      const x = data[offset++];
      const y = data[offset++];
      path.push(new Vector2(x, y));
    }
    result.push(path);
  }

  return result;
}

/**
 * Serialize a single Vector2[] to Float64Array
 */
export function serializePoints(points: Vector2[]): ShapeData {
  return serializePaths([points]);
}

/**
 * Deserialize Float64Array back to Vector2[]
 */
export function deserializePoints(shapeData: ShapeData): Vector2[] {
  const paths = deserializePaths(shapeData);
  return paths[0] ?? [];
}

// ============ Full Result Serialization ============

/**
 * Serializable generation params (no Vector2, no functions)
 * Can be sent to worker via postMessage
 */
export interface WorkerGenerationParams {
  seed: string;
  width: number;
  height: number;
  tensorFields?: Array<{
    type: 'grid' | 'radial';
    centre: Point2D;
    size: number;
    decay: number;
    theta?: number;
  }>;
  coastline?: {
    enabled: boolean;
    noise: { enabled: boolean; size: number; angle: number };
  };
  river?: {
    enabled: boolean;
    noise: { enabled: boolean; size: number; angle: number };
    bankSize: number;
    size: number;
  };
  roads?: {
    main?: Record<string, number>;
    major?: Record<string, number>;
    minor?: Record<string, number>;
  };
  buildings?: {
    maxLength?: number;
    minArea?: number;
    shrinkSpacing?: number;
    chanceNoDivide?: number;
  };
}

/**
 * Convert GenerationParams to WorkerGenerationParams
 */
export function toWorkerParams(params: {
  seed: string;
  width: number;
  height: number;
  tensorFields?: Array<{
    type: 'grid' | 'radial';
    centre: { x: number; y: number };
    size: number;
    decay: number;
    theta?: number;
  }>;
  coastline?: { enabled: boolean; noise: { enabled: boolean; size: number; angle: number } };
  river?: {
    enabled: boolean;
    noise: { enabled: boolean; size: number; angle: number };
    bankSize: number;
    size: number;
  };
  roads?: Record<string, unknown>;
  buildings?: {
    maxLength?: number;
    minArea?: number;
    shrinkSpacing?: number;
    chanceNoDivide?: number;
  };
}): WorkerGenerationParams {
  return {
    ...params,
    tensorFields: params.tensorFields?.map(f => ({
      ...f,
      centre: { x: f.centre.x, y: f.centre.y },
    })),
  };
}

/**
 * Extract transferable ArrayBuffers from SerializedGenerationResult
 * Used with Comlink.transfer()
 */
export function getTransferables(result: SerializedGenerationResult): ArrayBuffer[] {
  const buffers: ArrayBuffer[] = [];

  // Roads
  buffers.push(result.map2D.roads.main.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.roads.major.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.roads.minor.data.buffer as ArrayBuffer);

  // Water features
  buffers.push(result.map2D.coastline.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.seaPolygon.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.riverPolygon.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.coastlineRoads.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.secondaryRiver.data.buffer as ArrayBuffer);
  buffers.push(result.map2D.parks.data.buffer as ArrayBuffer);

  // Buildings
  for (const building of result.buildings) {
    buffers.push(building.footprint.data.buffer as ArrayBuffer);
  }

  return buffers;
}

// ============ Parameter Validation ============

/**
 * Sanitize generation parameters to ensure safe values.
 * Clamps values to prevent crashes or infinite loops.
 *
 * Key constraints:
 * - dsep < 5 causes exponential streamline growth
 * - riverSize must be > riverBankSize
 * - shrinkSpacing >= 20 causes negative-buffer polygons to vanish
 * - maxLength < 5 causes recursiveWalk to reject all valid blocks
 */
export function sanitizeGenerationParams(params: {
  seed: string;
  width: number;
  height: number;
  roads?: {
    main?: { dsep?: number; dtest?: number; dlookahead?: number };
    major?: { dsep?: number; dtest?: number; dlookahead?: number };
    minor?: { dsep?: number; dtest?: number; dlookahead?: number };
  };
  river?: {
    enabled?: boolean;
    bankSize?: number;
    size?: number;
    noise?: { enabled?: boolean; size?: number; angle?: number };
  };
  buildings?: {
    maxLength?: number;
    minArea?: number;
    shrinkSpacing?: number;
    chanceNoDivide?: number;
  };
  parks?: {
    enabled?: boolean;
    numBigParks?: number;
    numSmallParks?: number;
    minParkArea?: number;
  };
}): typeof params {
  return {
    ...params,
    width: Math.max(100, Math.min(2000, params.width)),
    height: Math.max(100, Math.min(2000, params.height)),
    roads: {
      main: params.roads?.main
        ? {
            ...params.roads.main,
            dsep: Math.max(5, params.roads.main.dsep ?? 400),
          }
        : undefined,
      major: params.roads?.major
        ? {
            ...params.roads.major,
            dsep: Math.max(5, params.roads.major.dsep ?? 100),
          }
        : undefined,
      minor: params.roads?.minor
        ? {
            ...params.roads.minor,
            dsep: Math.max(5, params.roads.minor.dsep ?? 20),
          }
        : undefined,
    },
    river: params.river
      ? {
          ...params.river,
          bankSize: Math.max(0.5, params.river.bankSize ?? 10),
          size: Math.max((params.river.bankSize ?? 10) + 1, params.river.size ?? 5),
        }
      : undefined,
    buildings: params.buildings
      ? {
          maxLength: Math.max(5, params.buildings.maxLength ?? 20),
          minArea: Math.max(5, params.buildings.minArea ?? 50),
          shrinkSpacing: Math.min(20, Math.max(0.5, params.buildings.shrinkSpacing ?? 4)),
          chanceNoDivide: Math.min(1, Math.max(0, params.buildings.chanceNoDivide ?? 0.05)),
        }
      : undefined,
    parks: params.parks
      ? {
          ...params.parks,
          minParkArea: Math.max(10, params.parks.minParkArea ?? 50),
        }
      : undefined,
  };
}
