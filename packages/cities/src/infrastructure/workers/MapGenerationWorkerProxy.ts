/**
 * MapGenerationWorkerProxy - Main thread interface to the worker
 *
 * Provides a clean API to communicate with the Web Worker via Comlink.
 * Falls back to main thread generation if workers are not available.
 *
 * @see docs/cities/worker.md
 */

import { wrap, proxy, releaseProxy } from 'comlink';
import type { GenerationParams, ProgressCallback } from '../../application/interfaces/IMapGenerator';
import type { SerializedGenerationResult } from '../../domain/types/Serialization';
import { deserializePaths, deserializePoints } from '../../domain/types/Serialization';
import type { Building, SecurityLevel } from '../../domain/entities/Building';
import { createBuilding } from '../../domain/entities/Building';

/**
 * Worker instance type
 */
type MapGeneratorWorker = {
  generate(params: GenerationParams, onProgress?: ProgressCallback): Promise<SerializedGenerationResult>;
  cancel(): void;
  isReady(): Promise<boolean>;
};

/**
 * Deserialized generation result
 */
export interface WorkerGenerationResult {
  map2D: {
    roads: {
      main: Vector2[][];
      major: Vector2[][];
      minor: Vector2[][];
    };
    coastline: Vector2[];
    seaPolygon: Vector2[];
    riverPolygon: Vector2[];
    coastlineRoads: Vector2[][];
    secondaryRiver: Vector2[];
    parks: Vector2[][];
  };
  buildings: Building[];
}

import { Vector2 } from 'three';

/**
 * Deserialize the serialized result from worker
 */
function deserializeResult(result: SerializedGenerationResult): WorkerGenerationResult {
  return {
    map2D: {
      roads: {
        main: deserializePaths(result.map2D.roads.main),
        major: deserializePaths(result.map2D.roads.major),
        minor: deserializePaths(result.map2D.roads.minor),
      },
      coastline: deserializePoints(result.map2D.coastline),
      seaPolygon: deserializePoints(result.map2D.seaPolygon),
      riverPolygon: deserializePoints(result.map2D.riverPolygon),
      coastlineRoads: deserializePaths(result.map2D.coastlineRoads),
      secondaryRiver: deserializePoints(result.map2D.secondaryRiver),
      parks: deserializePaths(result.map2D.parks),
    },
    buildings: result.buildings.map(b =>
      createBuilding(
        b.id,
        deserializePoints(b.footprint),
        b.height,
        b.roofType as Building['roofType'],
        {
          residents: b.attributes.residents,
          manager: b.attributes.manager,
          ipAddress: b.attributes.ipAddress,
          securityLevel: b.attributes.securityLevel as SecurityLevel,
          buildingCode: b.attributes.buildingCode,
          neighborhoodId: b.attributes.neighborhoodId,
        },
      ),
    ),
  };
}

/**
 * MapGenerationWorkerProxy
 *
 * Manages the worker lifecycle and provides a clean API.
 * Falls back to main thread if workers unavailable.
 */
export class MapGenerationWorkerProxy {
  private worker: MapGeneratorWorker | null = null;
  private workerInstance: Worker | null = null;

  /**
   * Initialize the worker
   */
  async init(): Promise<void> {
    if (this.worker) return;

    if (typeof Worker === 'undefined') {
      return;
    }

    try {
      this.workerInstance = new Worker(
        new URL('./mapGenerator.worker.ts', import.meta.url),
        { type: 'module' },
      );
      this.worker = wrap<MapGeneratorWorker>(this.workerInstance);
    } catch (error) {
      console.warn('[MapGenerationWorkerProxy] Worker creation failed:', error);
    }
  }

  /**
   * Check if worker is available
   */
  isWorkerAvailable(): boolean {
    return this.worker !== null;
  }

  /**
   * Generate city using worker
   *
   * @returns Deserialized result, or null if worker unavailable
   */
  async generate(
    params: GenerationParams,
    onProgress?: ProgressCallback,
  ): Promise<WorkerGenerationResult | null> {
    if (!this.worker) {
      await this.init();
    }

    if (!this.worker) {
      return null;
    }

    // Wrap callback with Comlink.proxy for cross-thread communication
    const progressCallback = onProgress ? proxy(onProgress) : undefined;

    const serializedResult = await this.worker.generate(params, progressCallback);

    return deserializeResult(serializedResult);
  }

  /**
   * Terminate the worker
   */
  terminate(): void {
    if (this.workerInstance) {
      this.workerInstance.terminate();
      this.workerInstance = null;
    }
    this.worker = null;
  }
}

/**
 * Singleton instance for convenience
 */
let instance: MapGenerationWorkerProxy | null = null;

/**
 * Get or create the singleton worker proxy
 */
export function getMapGenerationWorker(): MapGenerationWorkerProxy {
  if (!instance) {
    instance = new MapGenerationWorkerProxy();
  }
  return instance;
}

/**
 * Terminate and reset the singleton
 */
export function terminateMapGenerationWorker(): void {
  if (instance) {
    instance.terminate();
    instance = null;
  }
}