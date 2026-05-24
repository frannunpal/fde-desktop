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
  onCanvasDoubleClick?: ThreeRendererProps['onCanvasDoubleClick'];
  onTheatreToggle?: () => void;
  onFrame?: ThreeRendererProps['onFrame'];
  sky?: ThreeRendererProps['sky'];
  lights?: ThreeRendererProps['lights'];
  fog?: ThreeRendererProps['fog'];
  toneMapping?: ThreeRendererProps['toneMapping'];
  shadowConfig?: ThreeRendererProps['shadowConfig'];
  sceneBackground?: ThreeRendererProps['sceneBackground'];
  flyToTarget?: ThreeRendererProps['flyToTarget'];
  autoRotate?: ThreeRendererProps['autoRotate'];
}

export const ThreeMap: FC<ThreeMapProps> = ({
  sceneObjects,
  onBuildingHover,
  onBuildingClick,
  onCanvasDoubleClick,
  onTheatreToggle,
  onFrame,
  sky,
  lights,
  fog,
  toneMapping,
  shadowConfig,
  sceneBackground,
  flyToTarget,
  autoRotate,
}) => {
  const controlsRef = useRef<OrbitControls | null>(null);

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <ThreeRenderer
        sceneObjects={sceneObjects}
        onBuildingHover={onBuildingHover}
        onBuildingClick={onBuildingClick}
        onCanvasDoubleClick={onCanvasDoubleClick}
        onFrame={onFrame}
        sky={sky}
        lights={lights}
        fog={fog}
        toneMapping={toneMapping}
        shadowConfig={shadowConfig}
        sceneBackground={sceneBackground}
        flyToTarget={flyToTarget}
        autoRotate={autoRotate}
        cameraControlsRef={controlsRef}
      />
      <ThreeControls controlsRef={controlsRef} onTheatreToggle={onTheatreToggle} />
    </Box>
  );
};
