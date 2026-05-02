/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Receives WindowContentProps from the window system.
 * Manages the three views: 2D, 3D, Debug.
 *
 * @see packages/core/src/interfaces/IWindowContentProps.ts
 */

import { type FC, useEffect, useCallback } from 'react';
import { Box } from '@mantine/core';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { DebugCanvas } from '../Presentation/Components/DebugCanvas/DebugCanvas';
import { InfoSidebar } from '../Presentation/Components/InfoSidebar/InfoSidebar';

// ============================================================================
// Component
// ============================================================================

/**
 * Cities application root component.
 * Integrates with fde-desktop window system.
 */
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

  // Register the generate callback so child components can trigger generation without prop drilling
  useEffect(() => {
    registerGenerateCallback(() => generate(generationParams()));
  });

  // Notify ready and expose actions to menu bar
  useEffect(() => {
    notifyReady?.({
      actions: {
        generate: () => generate(generationParams()),
        cancel,
        setSeed,
        setViewMode,
      },
      status,
      viewMode,
    });
  }, [notifyReady, status, viewMode, generate, cancel, setSeed, setViewMode, generationParams]);

  // Generate initial city on mount
  useEffect(() => {
    if ((status === 'idle' || status === 'error') && !mapData) {
      generate(generationParams());
    }
  }, []); // Only on mount

  // Handle building click
  const handleBuildingClick = useCallback(
    (buildingId: string) => {
      selectBuilding(buildingId);
    },
    [selectBuilding],
  );

  // Handle building hover
  const handleBuildingHover = useCallback(
    (buildingId: string | null) => {
      hoverBuilding(buildingId);
    },
    [hoverBuilding],
  );

  useEffect(() => {
    console.log('status', status);
  }, [status]);

  return (
    <Box style={{ display: 'flex', height: '100%', width: '100%', position: 'relative' }}>
      {/* Main content area */}
      <Box style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {/* Progress overlay during generation */}
        {status === 'generating' && (
          <ProgressOverlay phase={phase} progress={progress} onCancel={cancel} />
        )}

        {/* Map canvas when generation is done */}
        {status === 'done' && mapData && viewMode === '2d' && (
          <MapCanvas
            key={seed}
            onBuildingClick={handleBuildingClick}
            onBuildingHover={handleBuildingHover}
          />
        )}

        {/* 3D view - WIP: Being rewritten with Takram integration */}
        {status === 'done' && mapData && viewMode === '3d' && (
          <Box
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              width: '100%',
            }}
          >
            <h1>WIP</h1>
          </Box>
        )}

        {/* Debug view - tensor field visualization */}
        {status === 'done' && mapData && viewMode === 'debug' && <DebugCanvas key={seed} />}

        {/* Error state */}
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

      {/* Sidebar */}
      {status === 'done' && <InfoSidebar />}
    </Box>
  );
};
