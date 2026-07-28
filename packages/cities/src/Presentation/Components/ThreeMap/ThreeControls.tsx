/**
 * ThreeControls — Zoom +/−, Theatre toggle, and FPS counter for ThreeMap
 *
 * Parallel to DeckGlControls but works with OrbitControls instead of Mapbox.
 */
import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { ActionIcon, Popover, Tooltip } from '@mantine/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ============================================================================
// Constants
// ============================================================================

const BTN_STYLE: React.CSSProperties = {
  width: 28,
  height: 28,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 13,
  borderRadius: 4,
};

// ============================================================================
// Component: FPS counter with dropdown (Three.js Stats widget)
// ============================================================================

interface FpsCounterProps {
  statsContainerRef: React.RefObject<HTMLDivElement | null>;
  statsOpen: boolean;
  onToggleStats: () => void;
  onCloseStats: () => void;
}

const FpsCounter: FC<FpsCounterProps> = ({
  statsContainerRef,
  statsOpen,
  onToggleStats,
  onCloseStats,
}) => {
  const [fps, setFps] = useState(0);
  const lastTime = useRef(0);
  const frameCount = useRef(0);

  useEffect(() => {
    let rafId: number;
    lastTime.current = performance.now();
    const loop = () => {
      frameCount.current++;
      const now = performance.now();
      const elapsed = now - lastTime.current;
      if (elapsed >= 500) {
        setFps(Math.round((frameCount.current * 1000) / elapsed));
        frameCount.current = 0;
        lastTime.current = now;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <Popover
      opened={statsOpen}
      onClose={onCloseStats}
      position="bottom-start"
      withArrow
      shadow="md"
      trapFocus={false}
    >
      <Popover.Target>
        <div
          onClick={onToggleStats}
          style={{
            cursor: 'pointer',
            width: 28,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 700,
            fontFamily: 'monospace',
            color: 'var(--mantine-color-dimmed)',
            background: 'var(--mantine-color-default)',
            border: '1px solid var(--mantine-color-default-border)',
            borderRadius: 'var(--mantine-radius-sm)',
            lineHeight: 1,
            userSelect: 'none',
          }}
        >
          {fps}
        </div>
      </Popover.Target>
      <Popover.Dropdown p={0} style={{ overflow: 'hidden' }}>
        <div ref={statsContainerRef} style={{ width: 80, height: 48 }} />
      </Popover.Dropdown>
    </Popover>
  );
};

// ============================================================================
// Component: Zoom controls
// ============================================================================

interface ZoomControlsProps {
  controlsRef: React.RefObject<OrbitControls | null>;
}

const ZoomControls: FC<ZoomControlsProps> = ({ controlsRef }) => {
  const handleZoomIn = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object as THREE.PerspectiveCamera;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    camera.position.addScaledVector(dir, 50);
    controls.update();
  }, [controlsRef]);

  const handleZoomOut = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object as THREE.PerspectiveCamera;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    camera.position.addScaledVector(dir, -50);
    controls.update();
  }, [controlsRef]);

  const handleReset = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.reset();
  }, [controlsRef]);

  return (
    <>
      <Tooltip label="Zoom in" withArrow position="right">
        <ActionIcon variant="default" size="sm" style={BTN_STYLE} onClick={handleZoomIn}>
          +
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Zoom out" withArrow position="right">
        <ActionIcon variant="default" size="sm" style={BTN_STYLE} onClick={handleZoomOut}>
          −
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Reset Camera" withArrow position="right">
        <ActionIcon variant="default" size="sm" style={BTN_STYLE} onClick={handleReset}>
          ⌂
        </ActionIcon>
      </Tooltip>
    </>
  );
};

// ============================================================================
// Component: Theatre toggle
// ============================================================================

interface TheatreToggleProps {
  onTheatreToggle?: () => void;
}

const TheatreToggle: FC<TheatreToggleProps> = ({ onTheatreToggle }) => {
  if (!onTheatreToggle) return null;

  return (
    <Tooltip label="Open Theatre" withArrow position="right">
      <ActionIcon variant="default" size="sm" onClick={onTheatreToggle} style={BTN_STYLE}>
        🎭
      </ActionIcon>
    </Tooltip>
  );
};

// ============================================================================
// Main export: ThreeControls
// ============================================================================

export interface ThreeControlsProps {
  controlsRef: React.RefObject<OrbitControls | null>;
  onTheatreToggle?: () => void;
  statsContainerRef: React.RefObject<HTMLDivElement | null>;
  statsOpen: boolean;
  onToggleStats: () => void;
  onCloseStats: () => void;
}

export const ThreeControls: FC<ThreeControlsProps> = ({
  controlsRef,
  onTheatreToggle,
  statsContainerRef,
  statsOpen,
  onToggleStats,
  onCloseStats,
}) => {
  return (
    <>
      {/* Zoom + FPS column */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 8,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          pointerEvents: 'auto',
        }}
      >
        <ZoomControls controlsRef={controlsRef} />
        <FpsCounter
          statsContainerRef={statsContainerRef}
          statsOpen={statsOpen}
          onToggleStats={onToggleStats}
          onCloseStats={onCloseStats}
        />
      </div>

      {/* Theatre toggle */}
      <div
        style={{
          position: 'absolute',
          top: 116,
          left: 8,
          zIndex: 10,
          pointerEvents: 'auto',
        }}
      >
        <TheatreToggle onTheatreToggle={onTheatreToggle} />
      </div>
    </>
  );
};
