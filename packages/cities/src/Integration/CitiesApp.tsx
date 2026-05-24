/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Views: 2D (Canvas2D via Zustand), 3D (Deck.gl), 3D Three.js.
 */

import { type FC, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useOpenApp } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../Infrastructure/Stores/citiesUIStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { DeckGLScene3D } from '../Presentation/Components/DeckGLMap';
import { ThreeScene3D } from '../Presentation/Components/ThreeMap';

// ============================================================================
// Component — 3D via Deck.gl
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
// Component — 3D via Three.js
// ============================================================================

const Three3DWrapper: FC<{ parentWindowId?: string }> = ({ parentWindowId }) => {
  const openApp = useOpenApp();

  const handleTheatreToggle = useCallback(() => {
    openApp('cities-theatre', { parentId: parentWindowId });
  }, [openApp, parentWindowId]);

  return (
    <Box style={{ position: 'relative', width: '100%', height: '100%' }}>
      <ThreeScene3D onTheatreToggle={handleTheatreToggle} />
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
    [
      seed,
      generationWidth,
      generationHeight,
      roadsConfig,
      coastlineConfig,
      riverConfig,
      parksConfig,
      buildingsConfig,
    ],
  );

  // Notify fde-desktop that we're ready after mount
  useEffect(() => {
    notifyReady?.({
      actions: { generate, cancel, setSeed, setViewMode },
      status,
      viewMode,
    });
  }, [notifyReady, generate, cancel, setSeed, setViewMode, status, viewMode]);

  // Auto-generate on mount if no roads exist (intentional mount-only effect)
  useEffect(() => {
    if (!mapData?.roads) {
      generate(generationParams());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    registerGenerateCallback(() => generate(generationParams()));
  }, [generate, generationParams]);

  const handleBuildingClick = useCallback(
    (id: string) => useCitiesUIStore.getState().setSelectedBuildingId(id),
    [],
  );
  const handleBuildingHover = useCallback((id: string | null) => {
    useCitiesUIStore.getState().setHoveredBuildingId(id);
  }, []);

  if (viewMode === '3d') return <Deck3DWrapper parentWindowId={win?.id} />;
  if (viewMode === '3d-three') return <Three3DWrapper parentWindowId={win?.id} />;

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
