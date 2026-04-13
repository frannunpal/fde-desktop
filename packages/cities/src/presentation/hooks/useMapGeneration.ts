/**
 * useMapGeneration - Hook for managing map generation in main thread
 *
 * Executes generation directly in main thread with chunking to keep UI responsive.
 * No Web Worker - generation runs with yieldToMain() for UI responsiveness.
 *
 * @see ACTION_PLAN.md - 9B
 */

import { useCallback, useRef } from 'react';
import type { GenerationParams, GenerationPhase } from '../../application/interfaces/IMapGenerator';
import { MapGenerationService } from '../../application/services/MapGenerationService';
import { useCitiesStore } from '../../infrastructure/stores/citiesStore';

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
  /** Whether ready - always true in main thread */
  isReady: boolean;
}

/**
 * Hook for managing map generation in main thread.
 *
 * Uses chunking with yieldToMain() to keep UI responsive.
 */
export function useMapGeneration(): UseMapGenerationReturn {
  const abortControllerRef = useRef<AbortController | null>(null);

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
      // Resetear cualquier estado anterior (incluyendo error persistido de localStorage)
      resetGeneration();

      if (status === 'generating') {
        return;
      }

      console.log('[useMapGen] Starting generation, params:', params);
      setGenerationStatus('generating');
      setGenerationPhase('initializing', 0);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        console.log('[useMapGen] Creating MapGenerationService');
        const service = new MapGenerationService();

        console.log('[useMapGen] Running generate');
        const result = await service.generate(params, (phase, progress) => {
          console.log('[useMapGen] progress:', phase, progress);
          setGenerationPhase(phase, progress);
        });

        console.log('[useMapGen] Done, buildings:', result.buildings.length);
        const tensorField = service.getTensorField();
        setGenerationDone(result.map2D, result.buildings, tensorField);
      } catch (err) {
        console.error('[useMapGen] Error:', err);
        const message = err instanceof Error ? err.message : 'Generation failed';
        console.log('[useMapGen] Setting error:', message);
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
    if (status !== 'generating') {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    resetGeneration();
  }, [status, resetGeneration]);

  return {
    status,
    phase,
    progress,
    error,
    generate,
    cancel,
    isReady: true,
  };
}
