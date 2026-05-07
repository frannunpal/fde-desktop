/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Views: 2D (Canvas2D via Zustand), 3D (Deck.gl + MapLibre), Debug (Canvas2D).
 */

import { type FC, useEffect, useCallback, useState } from 'react';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { DebugCanvas } from '../Presentation/Components/DebugCanvas/DebugCanvas';
import { InfoSidebar } from '../Presentation/Components/InfoSidebar/InfoSidebar';
import { DeckGLScene3D } from '../Presentation/Components/DeckGLMap';
import { CitiesTheatre } from '../Presentation/Components/CitiesTheatre';

// ============================================================================
// Component — 3D via Deck.gl + Zustand (self-contained)
// ============================================================================

const Deck3DWrapper: FC = () => {
  const [showTheatre, setShowTheatre] = useState(false);

  return (
    <Box style={{ position: 'relative', width: '100%', height: '100%' }}>
      <DeckGLScene3D />
      {/* Theatre toggle button */}
      <Box
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          zIndex: 10,
        }}
      >
        <button
          onClick={() => setShowTheatre(v => !v)}
          style={{
            padding: '6px 12px',
            background: showTheatre ? 'rgba(100, 200, 255, 0.2)' : 'rgba(0,0,0,0.5)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 4,
            color: showTheatre ? '#64c8ff' : 'rgba(255,255,255,0.7)',
            cursor: 'pointer',
            fontSize: 11,
            fontFamily: 'monospace',
          }}
        >
          {showTheatre ? '🎭 Theatre On' : '🎭 Theatre'}
        </button>
      </Box>
      {/* Theatre overlay panel */}
      {showTheatre && (
        <Box
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 360,
            height: '100%',
            zIndex: 9,
          }}
        >
          <CitiesTheatre fullScreen={false} />
        </Box>
      )}
    </Box>
  );
};

// ============================================================================
// Component — 2D/Debug via Zustand (unchanged)
// ============================================================================

export const CitiesApp: FC<WindowContentProps> = ({ notifyReady }) => {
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

  useEffect(() => {
    registerGenerateCallback(() => generate(generationParams()));
  });
  useEffect(() => {
    notifyReady?.({
      actions: { generate: () => generate(generationParams()), cancel, setSeed, setViewMode },
      status,
      viewMode,
    });
  }, [notifyReady, status, viewMode, generate, cancel, setSeed, setViewMode, generationParams]);
  useEffect(() => {
    if ((status === 'idle' || status === 'error') && !mapData) generate(generationParams());
  }, []);

  const handleBuildingClick = useCallback((id: string) => selectBuilding(id), [selectBuilding]);
  const handleBuildingHover = useCallback(
    (id: string | null) => hoverBuilding(id),
    [hoverBuilding],
  );

  if (viewMode === '3d') return <Deck3DWrapper />;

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
        {status === 'done' && mapData && viewMode === 'debug' && <DebugCanvas key={seed} />}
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
            <p>Generation failed</p>
            {error && <p style={{ color: 'red', fontSize: '12px' }}>{error}</p>}
            <button onClick={() => generate(generationParams())}>Retry</button>
          </Box>
        )}
      </Box>
      {status === 'done' && <InfoSidebar />}
    </Box>
  );
};
