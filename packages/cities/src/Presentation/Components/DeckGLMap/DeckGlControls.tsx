/**
 * DeckGlControls — Central hub for deck.gl widgets + map controls
 *
 * Exports:
 * - useDeckGlWidgets() hook → stable StatsWidget (only deck.gl widget that works with MapboxOverlay)
 * - MapControls component → React buttons for Zoom +/−, Reset North
 * - DeckGlControls component → Theatre toggle button
 */

import { useMemo, type FC, useCallback, useState, useEffect, useRef } from 'react';
import { ActionIcon, Tooltip } from '@mantine/core';
import type { Widget } from '@deck.gl/core';

// ============================================================================
// Hook: creates stable deck.gl widget instances
// Now empty — all controls are React-based.
// ============================================================================

export function useDeckGlWidgets(): Widget[] {
  return useMemo<Widget[]>(() => [], []);
}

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
// Component: Inline FPS counter
// ============================================================================

const FpsCounter: FC = () => {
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
    <div
      style={{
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
      }}
    >
      {fps}
    </div>
  );
};

// ============================================================================
// Component: Map controls (Zoom +/−, Reset North)
// Uses Mapbox map instance directly — works with both Mapbox and SunStudy maps.
// ============================================================================

interface MapControlsProps {
  /** Mapbox GL map instance */
  mapInstance: any;
}

export const MapControls: FC<MapControlsProps> = ({ mapInstance }) => {
  const handleZoomIn = useCallback(() => {
    mapInstance?.zoomIn?.({ duration: 300 });
  }, [mapInstance]);

  const handleZoomOut = useCallback(() => {
    mapInstance?.zoomOut?.({ duration: 300 });
  }, [mapInstance]);

  const handleResetNorth = useCallback(() => {
    mapInstance?.resetNorth?.({ duration: 300 });
  }, [mapInstance]);

  return (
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
      <Tooltip label="Reset North" withArrow position="right">
        <ActionIcon variant="default" size="sm" style={BTN_STYLE} onClick={handleResetNorth}>
          🧭
        </ActionIcon>
      </Tooltip>
      <FpsCounter />
    </div>
  );
};

// ============================================================================
// Component: Theatre toggle button
// ============================================================================

interface DeckGlControlsProps {
  /** Callback when the 🎭 Theatre toggle button is clicked */
  onTheatreToggle?: () => void;
}

export const DeckGlControls: FC<DeckGlControlsProps> = ({ onTheatreToggle }) => {
  if (!onTheatreToggle) return null;

  return (
    <div
      style={{
        position: 'absolute',
        // MapControls column: 3 buttons (28px each) + FpsCounter (24px) + 3×2px gaps + 8px top = ~106px
        top: 116,
        left: 8,
        zIndex: 10,
        pointerEvents: 'auto',
      }}
    >
      <Tooltip label="Open Theatre" withArrow position="right">
        <ActionIcon variant="default" size="sm" onClick={onTheatreToggle} style={BTN_STYLE}>
          🎭
        </ActionIcon>
      </Tooltip>
    </div>
  );
};
