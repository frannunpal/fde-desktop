/**
 * useMapGenerationRedux — Hook que genera con MapGenerationService y despacha a Redux
 *
 * Mirror de useMapGeneration.ts pero usando Redux en vez de Zustand.
 * Sin worker (main thread solo, para simplificar la migración).
 */

import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapGenerationService } from '../../Application/UseCases/MapGenerationService';
import {
  generationStart,
  generationProgress,
  generationDone,
  generationError,
  resetGeneration as resetGenAction,
} from '../../Infrastructure/Store/citiesActions';
import type { RootState } from '../../Infrastructure/Store';
import type { GenerationParams, GenerationPhase } from '../../Application/Ports/IMapGenerator';

const service = new MapGenerationService();

export function useMapGenerationRedux() {
  const dispatch = useDispatch();
  const abortRef = useRef<AbortController | null>(null);

  const status = useSelector((s: RootState) => s.cities.generation.status);
  const phase = useSelector((s: RootState) => s.cities.generation.phase);
  const progress = useSelector((s: RootState) => s.cities.generation.progress);
  const error = useSelector((s: RootState) => s.cities.generation.error);
  const seed = useSelector((s: RootState) => s.cities.seed);
  const roadsConfig = useSelector((s: RootState) => s.cities.roadsConfig);
  const coastlineConfig = useSelector((s: RootState) => s.cities.coastlineConfig);
  const riverConfig = useSelector((s: RootState) => s.cities.riverConfig);
  const parksConfig = useSelector((s: RootState) => s.cities.parksConfig);
  const buildingsConfig = useSelector((s: RootState) => s.cities.buildingsConfig);

  const generate = useCallback(
    async (params?: GenerationParams) => {
      if (status === 'generating') return;

      const p = params ?? {
        seed,
        width: 800,
        height: 600,
        roads: roadsConfig,
        coastline: coastlineConfig,
        river: riverConfig,
        parks: parksConfig,
        buildings: buildingsConfig,
      };

      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();
      p.signal = abortRef.current.signal;

      dispatch(resetGenAction());
      dispatch(generationStart());

      try {
        const result = await service.generate(p, (ph: GenerationPhase, prog: number) => {
          dispatch(generationProgress(ph, prog));
        });

        dispatch(generationDone(result.buildings, []));
      } catch (err: any) {
        dispatch(generationError(err?.message ?? 'Generation failed'));
      }
    },
    [
      status,
      seed,
      roadsConfig,
      coastlineConfig,
      riverConfig,
      parksConfig,
      buildingsConfig,
      dispatch,
    ],
  );

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    dispatch(resetGenAction());
  }, [dispatch]);

  // Auto-generate on first mount if idle
  useEffect(() => {
    if (status === 'idle') {
      generate();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { status, phase, progress, error, generate, cancel };
}
