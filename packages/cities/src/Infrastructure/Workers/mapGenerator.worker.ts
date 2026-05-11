/**
 * Map Generator Worker
 *
 * Web Worker that runs MapGenerationService off the main thread.
 * Uses Comlink for simple RPC-style communication.
 *
 * @see docs/cities/worker.md
 */

import { expose } from 'comlink';

import { MapGenerationService } from '../../Application/UseCases/MapGenerationService';
import type {
  GenerationParams,
  GenerationPhase,
  ProgressCallback,
} from '../../Application/Ports/IMapGenerator';
import type { SerializedGenerationResult } from '../../Domain/ValueObjects/Serialization';
import { serializePaths } from '../../Domain/ValueObjects/Serialization';

/**
 * Internal service instance (created once)
 */
let service: MapGenerationService | null = null;

/**
 * Track progress callbacks for cancellation
 */
let currentCallback: ((phase: GenerationPhase, progress: number) => void) | null = null;

/**
 * Serialize generation result for transfer back to main thread
 */
function serializeResult(
  result: Awaited<ReturnType<MapGenerationService['generate']>>,
): SerializedGenerationResult {
  return {
    map2D: {
      roads: {
        main: serializePaths(result.map2D.roads.main),
        major: serializePaths(result.map2D.roads.major),
        minor: serializePaths(result.map2D.roads.minor),
      },
      coastline: serializePaths([result.map2D.coastline]),
      seaPolygon: serializePaths([result.map2D.seaPolygon]),
      riverPolygon: serializePaths([result.map2D.riverPolygon]),
      coastlineRoads: serializePaths(result.map2D.coastlineRoads),
      secondaryRiver: serializePaths([result.map2D.secondaryRiver]),
      parks: serializePaths(result.map2D.parks),
    },
    buildings: result.buildings.map(b => ({
      id: b.id,
      footprint: serializePaths([b.footprint]),
      height: b.height,
      roofType: b.roofType,
      attributes: {
        residents: b.attributes.residents,
        manager: b.attributes.manager,
        ipAddress: b.attributes.ipAddress,
        securityLevel: b.attributes.securityLevel,
        buildingCode: b.attributes.buildingCode,
        neighborhoodId: b.attributes.neighborhoodId,
      },
    })),
  };
}

/**
 * Create or get existing service instance
 */
function getService(): MapGenerationService {
  if (!service) {
    service = new MapGenerationService();
  }
  return service;
}

/**
 * Worker API - exposed via Comlink
 */
let currentController: AbortController | null = null;

const workerApi = {
  /**
   * Generate a city map
   */
  async generate(
    params: GenerationParams,
    onProgress?: ProgressCallback,
  ): Promise<SerializedGenerationResult> {
    // Cancel any previous generation still running
    currentController?.abort();
    currentController = new AbortController();

    currentCallback = onProgress ?? null;

    const mapService = getService();

    // Progress callback wrapper
    const progressWrapper: ProgressCallback = (phase, progress) => {
      currentCallback?.(phase, progress);
      onProgress?.(phase, progress);
    };

    try {
      const result = await mapService.generate(
        { ...params, signal: currentController.signal },
        progressWrapper,
      );
      return serializeResult(result);
    } catch (e) {
      // If cancelled, re-throw so the caller knows generation was aborted
      if (currentController?.signal.aborted) {
        throw new DOMException('Generation cancelled', 'AbortError');
      }
      throw e;
    } finally {
      currentController = null;
      currentCallback = null;
    }
  },

  /**
   * Cancel current generation
   */
  cancel(): void {
    currentController?.abort();
    currentController = null;
    currentCallback = null;
  },

  /**
   * Check if worker is ready
   */
  isReady(): boolean {
    return true;
  },
};

// Expose the API via Comlink
expose(workerApi);

// Type export for main thread
export type MapGeneratorWorkerAPI = typeof workerApi;
