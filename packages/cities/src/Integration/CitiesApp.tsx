/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Views: 2D (Canvas2D via Zustand), 3D (Deck.gl + MapLibre), Debug (Canvas2D).
 */

import { type FC, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useOpenApp } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../Infrastructure/Stores/citiesFilterStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { DeckGLScene3D } from '../Presentation/Components/DeckGLMap';

// ============================================================================
// Component — 3D via Deck.gl + Zustand (self-contained)
// ============================================================================

const Deck3DWrapper: FC<{ parentWindowId?: string }> = ({ parentWindowId }) => {
  const openApp = useOpenApp();

  const handleTheatreToggle = useCallback(() => {
    openApp('cities-theatre', { parentId: parentWindowId });
  }, [openApp, parentWindowId]);

  return (
    <Box style={{ position: 'relative', width: '100%', height: '100%' }}>
      <DeckGLScene3D onTheatreToggle={handleTheatreToggle} />
    </Box>
  );
};

// ============================================================================
// Component — 2D/Debug via Zustand (unchanged)
// ============================================================================

export const CitiesApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const { t } = useTranslation('cities');
  const { status, phase, progress, error, generate, cancel } = useMapGeneration();
  const viewMode = useCitiesStore(s => s.viewMode);
  const seed = useCitiesStore(s => s.seed);
  const hoverBuilding = useCitiesStore(s => s.hoverBuilding);
  const setViewMode = useCitiesStore(s => s.setViewMode);
  const setSeed = useCitiesStore(s => s.setSeed);
  const mapData = useCitiesStore(s => s.mapData);
  const roadsConfig = useCitiesStore(s => s.roadsConfig);
  const coastlineConfig = useCitiesStore(s => s.coastlineConfig);
  const riverConfig = useCitiesStore(s => s.riverConfig);
  const parksConfig = useCitiesStore(s => s.parksConfig);
  const buildingsConfig = useCitiesStore(s => s.buildingsConfig);
  const generationWidth = useCitiesStore(s => s.generationWidth);
  const generationHeight = useCitiesStore(s => s.generationHeight);

  const generationParams = useCallback(
    () => ({
      seed,
      width: generationWidth,
      height: generationHeight,
      roads: roadsConfig,
      coastline: coastlineConfig,
      river: riverConfig,
      parks: parksConfig,
      buildings: buildingsConfig,
    }),
    [seed, roadsConfig, coastlineConfig, riverConfig, parksConfig, buildingsConfig, generationWidth, generationHeight],
  );

  // Register generate callback (fires on config changes to keep ref fresh)
  useEffect(() => {
    registerGenerateCallback(() => generate(generationParams()));
    // No cleanup needed — registerGenerateCallback just overwrites a module-level ref
  }, [generate, generationParams]);
  useEffect(() => {
    notifyReady?.({
      actions: { generate: () => generate(generationParams()), cancel, setSeed, setViewMode },
      status,
      viewMode,
    });
  }, [notifyReady, status, viewMode, generate, cancel, setSeed, setViewMode, generationParams]);
  // Mount-effect: auto-generate on idle/error without mapData
  useEffect(() => {
    if ((status === 'idle' || status === 'error') && !mapData) generate(generationParams());
    // Only auto-generate on mount when idle/error with no map data.
    // Skipping deps ensures we don't re-trigger on every state transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const handleBuildingClick = useCallback(
    (id: string) => useCitiesFilterStore.getState().setSelectedBuildingId(id),
    [],
  );
  const handleBuildingHover = useCallback(
    (id: string | null) => hoverBuilding(id),
    [hoverBuilding],
  );

  if (viewMode === '3d') return <Deck3DWrapper parentWindowId={win?.id} />;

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
      <Box style={{ flex: 1, minHeight: 0, minWidth: 0, position: 'relative', overflow: 'hidden' }}>
        {status === 'generating' && (
          <ProgressOverlay phase={phase} progress={progress} onCancel={cancel} />
        )}
        {status === 'done' && mapData && viewMode === '2d' && (
          <MapCanvas
            key={seed}
            onBuildingClick={handleBuildingClick}
            onBuildingHover={handleBuildingHover}
          />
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
            <p>{t('cities:generation.failed')}</p>
            {error && <p style={{ color: 'red', fontSize: '12px' }}>{error}</p>}
            <button onClick={() => generate(generationParams())}>
              {t('cities:generation.retry')}
            </button>
          </Box>
        )}
      </Box>
    </Box>
  );
};
