/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Views: 2D (Canvas2D via Zustand), 3D (Deck.gl + MapLibre), Debug (Canvas2D).
 */

import { type FC, useEffect, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useOpenApp, useSkin } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { InfoSidebar } from '../Presentation/Components/InfoSidebar/InfoSidebar';
import { DeckGLScene3D, SunStudyMap } from '../Presentation/Components/DeckGLMap';
import { TheatreToolbar } from '../Presentation/Components/CitiesTheatre/TheatreToolbar';

// ============================================================================
// Component — 3D via Deck.gl + Zustand (self-contained)
// ============================================================================

const Deck3DWrapper: FC<{ parentWindowId?: string; isSunStudy?: boolean }> = ({
  parentWindowId,
  isSunStudy,
}) => {
  const openApp = useOpenApp();
  const skin = useSkin();
  const [theatreOpen, setTheatreOpen] = useState(false);

  const handleTheatreToggle = useCallback(() => {
    openApp('cities-theatre', { parentId: parentWindowId });
    setTheatreOpen(true);
  }, [openApp, parentWindowId]);

  const toolbarBg = (skin?.colors?.window ?? '#2a2a32') + 'bf';

  return (
    <Box style={{ position: 'relative', width: '100%', height: '100%' }}>
      {isSunStudy ? <SunStudyMap /> : <DeckGLScene3D />}
      {isSunStudy ? (
        /* Sun Study: inline time-of-day toolbar */
        <Box
          style={{
            position: 'absolute',
            bottom: 32,
            left: 8,
            right: 8,
            zIndex: 10,
            backgroundColor: toolbarBg,
            backdropFilter: 'blur(12px) opacity(20%)',
            borderRadius: 8,
            padding: 4,
          }}
        >
          <TheatreToolbar />
        </Box>
      ) : (
        /* 3D: button to open full CitiesTheatre window */
        <Box
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 10,
          }}
        >
          <button
            onClick={handleTheatreToggle}
            style={{
              padding: '6px 12px',
              background: theatreOpen ? 'rgba(100, 200, 255, 0.2)' : 'rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 4,
              color: theatreOpen ? '#64c8ff' : 'rgba(255,255,255,0.7)',
              cursor: 'pointer',
              fontSize: 11,
            }}
          >
            🎭 Theatre
          </button>
        </Box>
      )}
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
  const selectBuilding = useCitiesStore(s => s.selectBuilding);
  const hoverBuilding = useCitiesStore(s => s.hoverBuilding);
  const setViewMode = useCitiesStore(s => s.setViewMode);
  const setSeed = useCitiesStore(s => s.setSeed);
  const mapData = useCitiesStore(s => s.mapData);
  const roadsConfig = useCitiesStore(s => s.roadsConfig);
  const coastlineConfig = useCitiesStore(s => s.coastlineConfig);
  const riverConfig = useCitiesStore(s => s.riverConfig);
  const parksConfig = useCitiesStore(s => s.parksConfig);
  const buildingsConfig = useCitiesStore(s => s.buildingsConfig);

  const generationParams = useCallback(
    () => ({
      seed,
      width: 800,
      height: 600,
      roads: roadsConfig,
      coastline: coastlineConfig,
      river: riverConfig,
      parks: parksConfig,
      buildings: buildingsConfig,
    }),
    [seed, roadsConfig, coastlineConfig, riverConfig, parksConfig, buildingsConfig],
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
  // (skip in SunStudy view — it doesn't need procedural city data)
  useEffect(() => {
    if (viewMode === '3d-sun') return;
    if ((status === 'idle' || status === 'error') && !mapData) generate(generationParams());
    // Only auto-generate on mount when idle/error with no map data.
    // Skipping deps ensures we don't re-trigger on every state transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const handleBuildingClick = useCallback((id: string) => selectBuilding(id), [selectBuilding]);
  const handleBuildingHover = useCallback(
    (id: string | null) => hoverBuilding(id),
    [hoverBuilding],
  );

  if (viewMode === '3d') return <Deck3DWrapper parentWindowId={win?.id} />;
  if (viewMode === '3d-sun') return <Deck3DWrapper parentWindowId={win?.id} isSunStudy />;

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
      {status === 'done' && <InfoSidebar />}
    </Box>
  );
};
