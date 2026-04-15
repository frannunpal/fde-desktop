/**
 * PerfOverlay - Performance statistics overlay for 3D canvas
 *
 * Displays FPS, GPU renderer, draw calls, triangles, geometries, and memory.
 * This is a DOM component rendered OUTSIDE the R3F Canvas.
 * The gl renderer reference is passed from inside the Canvas via a ref callback.
 */

import { type FC, useState, useEffect, useCallback } from 'react';
import type { WebGLRenderer } from 'three';

// ============================================================================
// Types
// ============================================================================

interface PerfStats {
  fps: number;
  gpuRenderer: string;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  memoryMB: number;
}

// ============================================================================
// Styles
// ============================================================================

const OVERLAY_STYLE: React.CSSProperties = {
  position: 'absolute',
  top: 10,
  right: 10,
  background: 'rgba(0, 0, 0, 0.75)',
  color: '#fff',
  fontFamily: 'monospace',
  fontSize: 11,
  padding: '8px 12px',
  borderRadius: 4,
  lineHeight: 1.6,
  zIndex: 100,
  pointerEvents: 'none',
  minWidth: 140,
};

const STAT_ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 8,
};

// ============================================================================
// DOM Overlay Component (renders OUTSIDE Canvas)
// ============================================================================

export interface PerfOverlayProps {
  gl: WebGLRenderer | null;
}

/**
 * Performance overlay rendered as DOM outside the R3F Canvas.
 * Receives the WebGL renderer via prop.
 */
export const PerfOverlay: FC<PerfOverlayProps> = ({ gl }) => {
  const [stats, setStats] = useState<PerfStats | null>(null);

  useEffect(() => {
    if (!gl) return;

    let frameId: number;
    let lastTime = performance.now();
    let frameCount = 0;

    const updateStats = () => {
      frameCount++;
      const now = performance.now();

      if (now - lastTime >= 1000) {
        try {
          const info = gl.info;
          const context = gl.getContext();
          const renderer = context.getParameter(context.RENDERER);

          // Estimate memory (Chrome only)
          const perfMemory = (performance as unknown as { memory?: { usedJSHeapSize?: number } })
            .memory;
          const memoryMB = perfMemory?.usedJSHeapSize
            ? Math.round(perfMemory.usedJSHeapSize / 1024 / 1024)
            : 0;

          setStats({
            fps: Math.round((frameCount * 1000) / (now - lastTime)),
            gpuRenderer: renderer ?? 'Unknown',
            drawCalls: info.render.calls,
            triangles: info.render.triangles,
            geometries: info.memory.geometries,
            textures: info.memory.textures,
            programs: info.programs?.length ?? 0,
            memoryMB,
          });
        } catch {
          // Renderer may be disposed
        }

        frameCount = 0;
        lastTime = now;
      }

      frameId = requestAnimationFrame(updateStats);
    };

    frameId = requestAnimationFrame(updateStats);
    return () => cancelAnimationFrame(frameId);
  }, [gl]);

  if (!stats) {
    return null;
  }

  const fpsColor = stats.fps < 30 ? '#ff6060' : stats.fps < 50 ? '#ffaa60' : '#60ff60';
  const gpuName = stats.gpuRenderer?.split('/')[0] ?? 'Unknown';

  return (
    <div style={OVERLAY_STYLE}>
      <div style={STAT_ROW_STYLE}>
        <span>FPS:</span>
        <span style={{ color: fpsColor, fontWeight: 'bold' }}>{stats.fps}</span>
      </div>
      <div style={STAT_ROW_STYLE}>
        <span>Draw calls:</span>
        <span>{stats.drawCalls}</span>
      </div>
      <div style={STAT_ROW_STYLE}>
        <span>Triangles:</span>
        <span>{stats.triangles.toLocaleString()}</span>
      </div>
      <div style={STAT_ROW_STYLE}>
        <span>Geometries:</span>
        <span>{stats.geometries}</span>
      </div>
      <div style={STAT_ROW_STYLE}>
        <span>GPU:</span>
        <span style={{ fontSize: 10, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {gpuName}
        </span>
      </div>
      {stats.memoryMB > 0 && (
        <div style={STAT_ROW_STYLE}>
          <span>Memory:</span>
          <span>{stats.memoryMB}MB</span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Hook: Capture gl from inside Canvas and expose via callback
// ============================================================================

/**
 * Hook to capture the WebGL renderer from inside R3F Canvas.
 * Returns a callback ref to pass to a component inside Canvas,
 * and the current gl reference.
 *
 * Usage:
 *   const { glRef, onGlReady } = usePerfGlCapture();
 *   // Inside Canvas: <GlCapture onCaptured={onGlReady} />
 *   // Outside Canvas: <PerfOverlay gl={glRef.current} />
 */
export function usePerfGlCapture() {
  const glRef = useState<WebGLRenderer | null>(null);
  const [gl, setGl] = glRef;

  const onGlReady = useCallback(
    (renderer: WebGLRenderer) => {
      setGl(renderer);
    },
    [setGl],
  );

  return { gl, onGlReady };
}
