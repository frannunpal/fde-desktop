/**
 * DeckGLScene3D — 3D City Rendering with Deck.gl + Zustand
 *
 * Self-contained 3D component using Zustand store (no Redux needed).
 * Generation is handled by useMapGeneration hook, same as 2D view.
 * Tries to load from IndexedDB cache before generating.
 */

import { Box } from '@mantine/core';
import { useEffect, useRef } from 'react';
import { useMapGeneration } from '../../Hooks/useMapGeneration';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { useScannerTime } from '../../Hooks/useScannerTime';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { ProgressOverlay } from '../ProgressOverlay/ProgressOverlay';
import { DeckGLMap } from './DeckGLMap';

export function DeckGLScene3D({ onTheatreToggle }: { onTheatreToggle?: () => void }) {
  // Activate day/night cycle — writes to flat store fields that DeckGLMap reads.
  // Theatre overrides write to the same fields so they take over when active.
  useDayNightCycle();

  const scannerEnabled = useCitiesStore(
    s =>
      (s.sceneNodes.find(n => n.schemaType === 'building-mesh')?.values
        ?.scannerEnabled as boolean) ?? false,
  );
  const hasSelectedBuilding = useCitiesStore(s => s.selectedBuildingId !== null);
  // RAF loop runs when the manual scanner is on OR when a building is selected.
  useScannerTime(scannerEnabled || hasSelectedBuilding);

  const { status, phase, progress, error, generate, cancel, loadFromCache } = useMapGeneration();
  const seed = useCitiesStore(s => s.seed);
  const buildings = useCitiesStore(s => s.buildings);
  const roadsConfig = useCitiesStore(s => s.roadsConfig);
  const buildingsConfig = useCitiesStore(s => s.buildingsConfig);
  const coastlineConfig = useCitiesStore(s => s.coastlineConfig);
  const riverConfig = useCitiesStore(s => s.riverConfig);
  const parksConfig = useCitiesStore(s => s.parksConfig);
  const generationAttempted = useRef(false);

  // Use refs to avoid stale closures while keeping [] deps
  const initParamsRef = useRef({
    buildings,
    status,
    seed,
    roadsConfig,
    buildingsConfig,
    coastlineConfig,
    riverConfig,
    parksConfig,
  });

  const generateRef = useRef(generate);
  const loadFromCacheRef = useRef(loadFromCache);

  // Sync refs after render to avoid mutating refs during render (React no-no)
  useEffect(() => {
    initParamsRef.current = {
      buildings,
      status,
      seed,
      roadsConfig,
      buildingsConfig,
      coastlineConfig,
      riverConfig,
      parksConfig,
    };
    generateRef.current = generate;
    loadFromCacheRef.current = loadFromCache;
  }, [
    buildings,
    status,
    seed,
    roadsConfig,
    buildingsConfig,
    coastlineConfig,
    riverConfig,
    parksConfig,
    generate,
    loadFromCache,
  ]);

  // Try to load from cache on mount, then generate if needed
  useEffect(() => {
    const init = async () => {
      if (generationAttempted.current) return;
      generationAttempted.current = true;

      const {
        buildings,
        status,
        seed,
        roadsConfig,
        buildingsConfig,
        coastlineConfig,
        riverConfig,
        parksConfig,
      } = initParamsRef.current;

      // If we already have buildings loaded, skip
      if (buildings.length > 0) {
        console.log('[DeckGLScene3D] Buildings already loaded, skipping generation');
        return;
      }

      // Try to load from IndexedDB cache
      if (status === 'idle') {
        console.log('[DeckGLScene3D] Trying to load seed from cache:', seed);
        const cacheHit = await loadFromCacheRef.current(seed);
        if (cacheHit) {
          console.log('[DeckGLScene3D] Cache hit, city restored from IndexedDB');
          return;
        }
        console.log('[DeckGLScene3D] Cache miss, generating new city');
      }

      // Generate if no cache hit
      if (status === 'idle' || status === 'error') {
        generateRef.current({
          seed,
          width: 800,
          height: 600,
          roads: roadsConfig,
          buildings: buildingsConfig,
          coastline: coastlineConfig,
          river: riverConfig,
          parks: parksConfig,
        });
      }
    };

    init();
  }, []);

  return (
    <Box
      style={{
        display: 'flex',
        height: '100%',
        width: '100%',
        minHeight: 0,
        minWidth: 0,
        position: 'relative',
      }}
    >
      {status === 'generating' && (
        <ProgressOverlay phase={phase} progress={progress} onCancel={cancel} />
      )}
      {status === 'error' && (
        <Box
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '20px',
          }}
        >
          <p style={{ color: 'var(--mantine-color-error)' }}>Generation failed</p>
          {error && (
            <p
              style={{
                color: 'var(--mantine-color-dimmed)',
                fontSize: '12px',
                maxWidth: '400px',
                textAlign: 'center',
              }}
            >
              {error}
            </p>
          )}
          <button
            onClick={() =>
              generate({
                seed,
                width: 800,
                height: 600,
                roads: roadsConfig,
                buildings: buildingsConfig,
                coastline: coastlineConfig,
                river: riverConfig,
                parks: parksConfig,
              })
            }
            style={{ marginTop: '12px', padding: '8px 16px', cursor: 'pointer' }}
          >
            Retry
          </button>
        </Box>
      )}
      <DeckGLMap onTheatreToggle={onTheatreToggle} />
    </Box>
  );
}
