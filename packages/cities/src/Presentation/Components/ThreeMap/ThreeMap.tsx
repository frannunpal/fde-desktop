/**
 * ThreeMap - Container component wrapping ThreeRenderer (R3F Canvas)
 *
 * Renders the ThreeRenderer (R3F Canvas) with ThreeControls overlay.
 * Resize is handled automatically by R3F's Canvas.
 */
import { type FC, useRef } from 'react';
import { Box } from '@mantine/core';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ThreeRenderer } from './ThreeRenderer';
import type { ThreeRendererProps } from './ThreeRenderer';
import { ThreeControls } from './ThreeControls';

export interface ThreeMapProps {
  sceneObjects?: ThreeRendererProps['sceneObjects'];
  onBuildingHover?: ThreeRendererProps['onBuildingHover'];
  onBuildingClick?: ThreeRendererProps['onBuildingClick'];
  onBuildingDoubleClick?: ThreeRendererProps['onBuildingDoubleClick'];
  onCanvasDoubleClick?: ThreeRendererProps['onCanvasDoubleClick'];
  onTheatreToggle?: () => void;
  sky?: ThreeRendererProps['sky'];
  lights?: ThreeRendererProps['lights'];
  fog?: ThreeRendererProps['fog'];
  shadowConfig?: ThreeRendererProps['shadowConfig'];
  toneMapping?: ThreeRendererProps['toneMapping'];
  sceneBackground?: ThreeRendererProps['sceneBackground'];
  flyToTarget?: ThreeRendererProps['flyToTarget'];
  autoRotate?: ThreeRendererProps['autoRotate'];
  unselectedOpacity?: ThreeRendererProps['unselectedOpacity'];

  // ── Reactive props (FASE 0) ───────────────────────────────────────────
  hoveredBuildingId?: ThreeRendererProps['hoveredBuildingId'];
  selectedBuildingId?: ThreeRendererProps['selectedBuildingId'];
  scannerActive?: ThreeRendererProps['scannerActive'];
  scannerParams?: ThreeRendererProps['scannerParams'];
}

export const ThreeMap: FC<ThreeMapProps> = ({
  sceneObjects,
  onBuildingHover,
  onBuildingClick,
  onBuildingDoubleClick,
  onCanvasDoubleClick,
  onTheatreToggle,
  sky,
  lights,
  fog,
  shadowConfig,
  toneMapping,
  sceneBackground,
  flyToTarget,
  autoRotate,
  unselectedOpacity,
  hoveredBuildingId,
  selectedBuildingId,
  scannerActive,
  scannerParams,
}) => {
  const controlsRef = useRef<OrbitControls | null>(null);

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <ThreeRenderer
        sceneObjects={sceneObjects}
        onBuildingHover={onBuildingHover}
        onBuildingClick={onBuildingClick}
        onBuildingDoubleClick={onBuildingDoubleClick}
        onCanvasDoubleClick={onCanvasDoubleClick}
        sky={sky}
        lights={lights}
        fog={fog}
        toneMapping={toneMapping}
        shadowConfig={shadowConfig}
        sceneBackground={sceneBackground}
        flyToTarget={flyToTarget}
        autoRotate={autoRotate}
        cameraControlsRef={controlsRef}
        unselectedOpacity={unselectedOpacity}
        hoveredBuildingId={hoveredBuildingId}
        selectedBuildingId={selectedBuildingId}
        scannerActive={scannerActive}
        scannerParams={scannerParams}
      />
      <ThreeControls controlsRef={controlsRef} onTheatreToggle={onTheatreToggle} />
    </Box>
  );
};
