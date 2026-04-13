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
import { useMapGeneration } from '../presentation/hooks/useMapGeneration';
import { useCitiesStore } from '../infrastructure/stores/citiesStore';
import { ProgressOverlay } from '../presentation/components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../presentation/components/MapCanvas/MapCanvas';
import { InfoSidebar } from '../presentation/components/InfoSidebar/InfoSidebar';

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

  // Notify ready and expose actions to menu bar
  useEffect(() => {
    notifyReady?.({
      actions: {
        generate: () => generate({ seed, width: 800, height: 600 }),
        cancel,
        setSeed,
        setViewMode,
      },
      status,
      viewMode,
    });
  }, [notifyReady, status, viewMode, generate, cancel, setSeed, setViewMode, seed]);

  // Generate initial city on mount
  useEffect(() => {
    if ((status === 'idle' || status === 'error') && !mapData) {
      generate({ seed, width: 800, height: 600 });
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
    <Box style={{ display: 'flex', height: '100%', width: '100%' }}>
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

        {/* 3D view placeholder */}
        {status === 'done' && mapData && viewMode === '3d' && (
          <Box
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
            }}
          >
            3D View (TODO)
          </Box>
        )}

        {/* Debug view placeholder */}
        {status === 'done' && mapData && viewMode === 'debug' && (
          <Box
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
            }}
          >
            Debug View (TODO)
          </Box>
        )}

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
            <button onClick={() => generate({ seed, width: 800, height: 600 })}>Retry</button>
          </Box>
        )}
      </Box>

      {/* Sidebar */}
      {status === 'done' && <InfoSidebar />}
    </Box>
  );
};
