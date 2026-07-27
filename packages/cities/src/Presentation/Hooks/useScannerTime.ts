import { useEffect } from 'react';
import { scanTimeRef } from '../Effects/scannerBuildingExtension';

/** Shared ref to the Mapbox map instance — set by DeckGLMap so the RAF loop can trigger repaints. */
export const scanMapRef: { current: { triggerRepaint(): void } | null } = { current: null };

/**
 * Drives the scanner shader time uniform via a RAF loop.
 * Updates `scanTimeRef` each frame AND calls `map.triggerRepaint()` so that
 * Mapbox + deck.gl render a new frame even when the camera is idle.
 * Only runs when `enabled` is true.
 * The RAF loop always runs when enabled so the time advances; triggerRepaint
 * is gated on scanMapRef being populated so no cycles are wasted before the
 * map instance is wired up.
 */
export function useScannerTime(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      // Reset time so the next activation always starts the sweep from the bottom.
      scanTimeRef.current = 0;
      return;
    }

    // Anchor wall-clock start so elapsed time begins at 0 when enabled.
    const startWall = performance.now() / 1000;
    let rafId: number;
    const tick = () => {
      scanTimeRef.current = performance.now() / 1000 - startWall;
      scanMapRef.current?.triggerRepaint();
      rafId = requestAnimationFrame(tick);
    };
    // Kick Mapbox immediately so the newly-created scanner layer gets its first
    // draw() call without waiting for a camera move or the next RAF tick.
    scanMapRef.current?.triggerRepaint();
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      scanTimeRef.current = 0;
    };
  }, [enabled]);
}
