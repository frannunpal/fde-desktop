/**
 * CitiesApp - Main component for integration with fde-desktop
 *
 * Views: 2D (Canvas2D via Zustand), 3D (KeplerGl via Redux), Debug (Canvas2D).
 */

import { type FC, useEffect, useCallback } from 'react';
import { Box } from '@mantine/core';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { useMapGeneration } from '../Presentation/Hooks/useMapGeneration';
import { useCitiesStore } from '../Infrastructure/Stores/citiesStore';
import { registerGenerateCallback } from '../Infrastructure/Stores/generateCallbackRef';
import { ProgressOverlay } from '../Presentation/Components/ProgressOverlay/ProgressOverlay';
import { MapCanvas } from '../Presentation/Components/MapCanvas/MapCanvas';
import { DebugCanvas } from '../Presentation/Components/DebugCanvas/DebugCanvas';
import { InfoSidebar } from '../Presentation/Components/InfoSidebar/InfoSidebar';
import { getStore, getPersistor } from '../Infrastructure/Store';
import { KeplerScene3D } from '../Presentation/Components/KeplerMap/KeplerScene3D';

// ============================================================================
// Component — 3D via Redux/Kepler (self-contained)
// Store created lazily here, NOT at import time
// ============================================================================

const Kepler3DWrapper: FC = () => {
  const s = getStore();
  const p = getPersistor();
  return (
    <Provider store={s}>
      <PersistGate loading={null} persistor={p}>
        <KeplerScene3D />
      </PersistGate>
    </Provider>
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
      seed, width: 800, height: 600,
      roads: roadsConfig, coastline: coastlineConfig,
      river: riverConfig, parks: parksConfig, buildings: buildingsConfig,
    }),
    [seed, roadsConfig, coastlineConfig, riverConfig, parksConfig, buildingsConfig],
  );

  useEffect(() => { registerGenerateCallback(() => generate(generationParams())); });
  useEffect(() => {
    notifyReady?.({ actions: { generate: () => generate(generationParams()), cancel, setSeed, setViewMode }, status, viewMode });
  }, [notifyReady, status, viewMode, generate, cancel, setSeed, setViewMode, generationParams]);
  useEffect(() => { if ((status === 'idle' || status === 'error') && !mapData) generate(generationParams()); }, []);

  const handleBuildingClick = useCallback((id: string) => selectBuilding(id), [selectBuilding]);
  const handleBuildingHover = useCallback((id: string | null) => hoverBuilding(id), [hoverBuilding]);

  // 3D: delegate completely to Kepler/Redux wrapper
  if (viewMode === '3d') return <Kepler3DWrapper />;

  return (
    <Box style={{ display: 'flex', height: '100%', width: '100%', minHeight: 0, minWidth: 0, position: 'relative' }}>
      <Box style={{ flex: 1, minHeight: 0, minWidth: 0, position: 'relative', overflow: 'hidden' }}>
        {status === 'generating' && <ProgressOverlay phase={phase} progress={progress} onCancel={cancel} />}
        {status === 'done' && mapData && viewMode === '2d' && <MapCanvas key={seed} onBuildingClick={handleBuildingClick} onBuildingHover={handleBuildingHover} />}
        {status === 'done' && mapData && viewMode === 'debug' && <DebugCanvas key={seed} />}
        {status === 'error' && (
          <Box style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '20px' }}>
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
