/**
 * ThreeMap - Container component wrapping ThreeRenderer
 *
 * Automatically resizes to match its container dimensions.
 */
import { type FC, useRef, useState, useEffect } from 'react';
import { Box } from '@mantine/core';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ThreeRenderer } from './ThreeRenderer';
import type { ThreeRendererProps } from './ThreeRenderer';
import { ThreeControls } from './ThreeControls';
import type { Object3D } from 'three';

export interface ThreeMapProps {
  sceneObjects?: Object3D[];
  onBuildingHover?: (buildingId: string | null) => void;
  onBuildingClick?: (buildingId: string) => void;
  onCanvasDoubleClick?: () => void;
  onTheatreToggle?: () => void;
  onFrame?: (delta: number) => void;
  sky?: ThreeRendererProps['sky'];
  lights?: ThreeRendererProps['lights'];
  fog?: ThreeRendererProps['fog'];
  toneMapping?: ThreeRendererProps['toneMapping'];
  shadowConfig?: ThreeRendererProps['shadowConfig'];
  sceneBackground?: ThreeRendererProps['sceneBackground'];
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
}) => {
  const controlsRef = useRef<OrbitControls | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });

  // Measure container with ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };

    // Initial measurement
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}
    >
      <ThreeRenderer
        width={size.width}
        height={size.height}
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
        cameraControlsRef={controlsRef}
      />
      <ThreeControls
        controlsRef={controlsRef}
        onTheatreToggle={onTheatreToggle}
      />
    </Box>
  );
};
