/**
 * ICityCache - Port for persisting generated cities so they can be restored
 * without re-running the generator.
 *
 * Heavy data (mapData + buildings) lives outside Zustand persist (localStorage
 * is too small) — adapter implementation uses IndexedDB.
 */

import type { Building } from '../../Domain/Entities/Building';
import type { NoiseParams } from '../../Domain/Geometry/TensorField';
import type { GeneratedMapData } from './IMapGenerator';

/**
 * Inputs needed to deterministically reconstruct a TensorField.
 *
 * The TensorField wraps a `NoiseFunction2D` that closes over a non-serializable
 * PRNG, so we do not serialize the field directly — we record its inputs and
 * rebuild it on read.
 */
export interface TensorFieldRecipe {
  noiseParams: NoiseParams;
  /** Original generation seed (used to reseed simplex noise). */
  seedString: string;
  parks: Array<Array<{ x: number; y: number }>>;
  sea: Array<{ x: number; y: number }>;
  river: Array<{ x: number; y: number }>;
  ignoreRiver: boolean;
  smooth: boolean;
  basisFields: Array<
    | {
        type: 'grid';
        centre: { x: number; y: number };
        size: number;
        decay: number;
        theta: number;
      }
    | {
        type: 'radial';
        centre: { x: number; y: number };
        size: number;
        decay: number;
      }
  >;
}

/**
 * One cached city — the full restorable payload.
 */
export interface CityCacheEntry {
  seed: string;
  timestamp: number;
  mapData: GeneratedMapData;
  buildings: Building[];
  /** Null when the source path didn't expose a TensorField (e.g. worker path). */
  tensorFieldRecipe: TensorFieldRecipe | null;
  /** Cached GLTF binary (ArrayBuffer) for three.js rendering.
   *  Populated on first generation, reused on cache load.
   *  Stored as Blob in IndexedDB, retrieved as ArrayBuffer. */
  gltfBuffer?: ArrayBuffer;
}

/**
 * Storage port for city cache entries.
 *
 * Adapters: see Infrastructure/Adapters/IndexedDBCityCache.ts.
 */
export interface ICityCache {
  get(seed: string): Promise<CityCacheEntry | null>;
  put(entry: CityCacheEntry): Promise<void>;
  delete(seed: string): Promise<void>;
  /** Trim oldest entries beyond max. */
  prune(maxEntries: number): Promise<void>;
  clear(): Promise<void>;
}
