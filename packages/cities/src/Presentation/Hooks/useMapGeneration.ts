/**
 * useMapGeneration - Hook for managing map generation
 *
 * Primary: Uses Web Worker via Comlink for non-blocking generation
 * Fallback: Main thread with yieldToMain() if worker unavailable
 *
 * @see docs/cities/worker.md
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GenerationParams, GenerationPhase } from '../../Application/Ports/IMapGenerator';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';
import { MapGenerationService } from '../../Application/UseCases/MapGenerationService';
import { tensorFieldToRecipe } from '../../Application/UseCases/SerializeTensorField';
import type { Building } from '../../Domain/Entities';
import type { TensorField } from '../../Domain/Geometry/TensorField';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { IndexedDBCityCache } from '../../Infrastructure/Adapters/IndexedDBCityCache';
import {
  MapGenerationWorkerProxy,
  getMapGenerationWorker,
} from '../../Infrastructure/Workers/MapGenerationWorkerProxy';

const CACHE_MAX_ENTRIES = 20;

function writeCacheEntry(
  cache: IndexedDBCityCache,
  seed: string,
  result: { map2D: GeneratedMapData; buildings: Building[] },
  tensorField: TensorField | null,
): void {
  void cache
    .put({
      seed,
      timestamp: Date.now(),
      mapData: result.map2D,
      buildings: result.buildings,
      tensorFieldRecipe: tensorField ? tensorFieldToRecipe(tensorField, seed) : null,
    })
    .then(() => cityCache.prune(CACHE_MAX_ENTRIES))
    .catch(err => {
      console.warn('[useMapGen] cache write failed:', err);
    });
}

/**
 * Generation status hook return type
 */
export interface UseMapGenerationReturn {
  /** Current generation status */
  status: 'idle' | 'generating' | 'done' | 'error';
  /** Current generation phase */
  phase: GenerationPhase;
  /** Progress 0-1 */
  progress: number;
  /** Error message if status is 'error' */
  error: string | null;
  /** Start generation */
  generate: (params: GenerationParams) => Promise<void>;
  /** Cancel generation */
  cancel: () => void;
  /** Try to restore a city from the IndexedDB cache. Resolves true on hit. */
  loadFromCache: (seed: string) => Promise<boolean>;
  /** Whether ready - true for main thread, depends on worker init */
  isReady: boolean;
  /** Whether using worker (false = main thread fallback) */
  usingWorker: boolean;
}

/**
 * Hook for managing map generation with worker fallback.
 *
 * Priority:
 * 1. Web Worker (non-blocking, best performance)
 * 2. Main Thread with chunking (fallback)
 */
export function useMapGeneration(): UseMapGenerationReturn {
  const abortControllerRef = useRef<AbortController | null>(null);
  const workerRef = useRef<MapGenerationWorkerProxy | null>(null);
  const cityCacheRef = useRef<IndexedDBCityCache | null>(null);
  const [usingWorker, setUsingWorker] = useState(false);
  const [isReady, setIsReady] = useState(true);

  // Lazy initialization of IndexedDBCityCache
  function getCityCache(): IndexedDBCityCache {
    if (!cityCacheRef.current) {
      cityCacheRef.current = new IndexedDBCityCache();
    }
    return cityCacheRef.current;
  }

  const setGenerationStatus = useCitiesStore(s => s.setGenerationStatus);
  const setGenerationPhase = useCitiesStore(s => s.setGenerationPhase);
  const setGenerationError = useCitiesStore(s => s.setGenerationError);
  const setGenerationDone = useCitiesStore(s => s.setGenerationDone);
  const resetGeneration = useCitiesStore(s => s.resetGeneration);

  const status = useCitiesStore(s => s.generation.status);
  const phase = useCitiesStore(s => s.generation.phase);
  const progress = useCitiesStore(s => s.generation.progress);
  const error = useCitiesStore(s => s.generation.error);

  // Initialize worker on mount
  useEffect(() => {
    const initWorker = async () => {
      try {
        const worker = getMapGenerationWorker();
        await worker.init();
        workerRef.current = worker;
        setUsingWorker(worker.isWorkerAvailable());
        setIsReady(true);
        console.log('[useMapGen] Worker initialized, available:', worker.isWorkerAvailable());
      } catch (err) {
        console.warn('[useMapGen] Worker init failed, falling back to main thread:', err);
        setUsingWorker(false);
        setIsReady(true);
      }
    };

    initWorker();

    // Cleanup on unmount
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  /**
   * Generate using worker (primary) or main thread (fallback)
   */
  const generate = useCallback(
    async (params: GenerationParams) => {
      // Read current status at call time to avoid stale closure
      const currentStatus = useCitiesStore.getState().generation.status;
      if (currentStatus === 'generating') {
        return;
      }

      // Reset any previous state
      resetGeneration();

      console.log('[useMapGen] Starting generation, params:', params);
      setGenerationStatus('generating');
      setGenerationPhase('initializing', 0);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        // Try worker first
        if (workerRef.current?.isWorkerAvailable()) {
          console.log('[useMapGen] Using worker for generation');
          setUsingWorker(true);

          const result = await workerRef.current.generate(params, (phase, progress) => {
            console.log('[useMapGen] Worker progress:', phase, progress);
            setGenerationPhase(phase, progress);
          });

          if (result) {
            console.log('[useMapGen] Worker done, buildings:', result.buildings.length);
            // For worker, we don't have tensorField in the result
            // The main thread will need to handle this
            setGenerationDone(result.map2D, result.buildings, null);
            writeCacheEntry(getCityCache(), params.seed, result, null);
            return;
          }

          console.warn('[useMapGen] Worker returned null, falling back to main thread');
        }

        // Fallback to main thread
        console.log('[useMapGen] Using main thread for generation');
        setUsingWorker(false);

        const service = new MapGenerationService();

        const result = await service.generate(
          params,
          (phase: GenerationPhase, progress: number) => {
            console.log('[useMapGen] Main thread progress:', phase, progress);
            setGenerationPhase(phase, progress);
          },
        );

        console.log('[useMapGen] Main thread done, buildings:', result.buildings.length);
        const tensorField = service.getTensorField();
        setGenerationDone(result.map2D, result.buildings, tensorField);
        writeCacheEntry(getCityCache(), params.seed, result, tensorField);
      } catch (err) {
        console.error('[useMapGen] Error:', err);
        const message = err instanceof Error ? err.message : 'Generation failed';
        console.log('[useMapGen] Setting error:', message);
        setGenerationError(message);
      }
    },
    [
      resetGeneration,
      setGenerationStatus,
      setGenerationPhase,
      setGenerationError,
      setGenerationDone,
    ],
  );

  const cancel = useCallback(() => {
    if (useCitiesStore.getState().generation.status !== 'generating') {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    resetGeneration();
  }, [resetGeneration]);

  const loadFromCache = useCallback(async (seed: string): Promise<boolean> => {
    try {
      const entry = await getCityCache().get(seed);
      if (!entry) return false;
      useCitiesStore.getState().loadFromCache(entry);
      return true;
    } catch (err) {
      console.warn('[useMapGen] cache read failed:', err);
      return false;
    }
  }, []);

  return {
    status,
    phase,
    progress,
    error,
    generate,
    cancel,
    loadFromCache,
    isReady,
    usingWorker,
  };
}

/**
 * Hook that forces main thread generation (for testing)
 */
export function useMapGenerationMainThread(): UseMapGenerationReturn {
  const abortControllerRef = useRef<AbortController | null>(null);

  const cityCacheRef = useRef<IndexedDBCityCache | null>(null);

  // Lazy initialization of IndexedDBCityCache
  function getCityCache(): IndexedDBCityCache {
    if (!cityCacheRef.current) {
      cityCacheRef.current = new IndexedDBCityCache();
    }
    return cityCacheRef.current;
  }

  const setGenerationStatus = useCitiesStore(s => s.setGenerationStatus);
  const setGenerationPhase = useCitiesStore(s => s.setGenerationPhase);
  const setGenerationError = useCitiesStore(s => s.setGenerationError);
  const setGenerationDone = useCitiesStore(s => s.setGenerationDone);
  const resetGeneration = useCitiesStore(s => s.resetGeneration);

  const status = useCitiesStore(s => s.generation.status);
  const phase = useCitiesStore(s => s.generation.phase);
  const progress = useCitiesStore(s => s.generation.progress);
  const error = useCitiesStore(s => s.generation.error);

  const generate = useCallback(
    async (params: GenerationParams) => {
      resetGeneration();

      if (status === 'generating') {
        return;
      }

      console.log('[useMapGenMainThread] Starting generation');
      setGenerationStatus('generating');
      setGenerationPhase('initializing', 0);

      try {
        const service = new MapGenerationService();

        const result = await service.generate(
          params,
          (phase: GenerationPhase, progress: number) => {
            setGenerationPhase(phase, progress);
          },
        );

        const tensorField = service.getTensorField();
        setGenerationDone(result.map2D, result.buildings, tensorField);
        writeCacheEntry(getCityCache(), params.seed, result, tensorField);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Generation failed';
        setGenerationError(message);
      }
    },
    [
      status,
      resetGeneration,
      setGenerationStatus,
      setGenerationPhase,
      setGenerationError,
      setGenerationDone,
    ],
  );

  const cancel = useCallback(() => {
    if (status !== 'generating') return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    resetGeneration();
  }, [status, resetGeneration]);

  const loadFromCache = useCallback(async (seed: string): Promise<boolean> => {
    try {
      const entry = await getCityCache().get(seed);
      if (!entry) return false;
      useCitiesStore.getState().loadFromCache(entry);
      return true;
    } catch (err) {
      console.warn('[useMapGenMainThread] cache read failed:', err);
      return false;
    }
  }, []);

  return {
    status,
    phase,
    progress,
    error,
    generate,
    cancel,
    loadFromCache,
    isReady: true,
    usingWorker: false,
  };
}
