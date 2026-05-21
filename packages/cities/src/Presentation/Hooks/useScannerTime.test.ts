import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { scanTimeRef } from '../Effects/scannerBuildingExtension';
import { useScannerTime, scanMapRef } from './useScannerTime';

// ============================================================================
// Mocks
// ============================================================================

/** Track RAF callbacks so we can tick them manually */
let rafCallbacks: Map<number, FrameRequestCallback> = new Map();
let nextRafId = 1;

beforeEach(() => {
  rafCallbacks = new Map();
  nextRafId = 1;

  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
    (cb: FrameRequestCallback): number => {
      const id = nextRafId++;
      rafCallbacks.set(id, cb);
      return id;
    },
  );

  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
    rafCallbacks.delete(id);
  });

  vi.spyOn(performance, 'now').mockReturnValue(1000); // anchor at 1s

  // Reset refs
  scanTimeRef.current = 0;
  scanMapRef.current = null;
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ============================================================================
// Helpers
// ============================================================================

/** Tick one RAF frame: advance performance.now by `deltaMs`, fire one callback */
function tickRaf(deltaMs: number = 16): void {
  // Advance the clock
  const now = performance.now() as number;
  vi.mocked(performance.now).mockReturnValue(now + deltaMs);

  // Fire all queued RAF callbacks (normally only one)
  const ids = [...rafCallbacks.keys()];
  for (const id of ids) {
    const cb = rafCallbacks.get(id);
    if (cb) {
      cb(performance.now());
    }
  }
  // Clean up callbacks that scheduled themselves again are re-added
}

// ============================================================================
// Tests
// ============================================================================

describe('useScannerTime', () => {
  describe('when disabled (enabled=false)', () => {
    it('resets scanTimeRef to 0', () => {
      scanTimeRef.current = 42;
      renderHook(() => useScannerTime(false));
      expect(scanTimeRef.current).toBe(0);
    });

    it('does not call requestAnimationFrame', () => {
      renderHook(() => useScannerTime(false));
      expect(window.requestAnimationFrame).not.toHaveBeenCalled();
    });

    it('does not call triggerRepaint on scanMapRef', () => {
      const triggerRepaint = vi.fn();
      scanMapRef.current = { triggerRepaint };
      renderHook(() => useScannerTime(false));
      expect(triggerRepaint).not.toHaveBeenCalled();
    });

    it('cleans up — resets scanTimeRef when switching from enabled to disabled', () => {
      scanTimeRef.current = 99;
      scanMapRef.current = { triggerRepaint: vi.fn() };
      const { rerender } = renderHook(
        ({ enabled }: { enabled: boolean }) => useScannerTime(enabled),
        {
          initialProps: { enabled: true },
        },
      );
      tickRaf(16);
      expect(scanTimeRef.current).toBeGreaterThan(0);
      rerender({ enabled: false });
      expect(scanTimeRef.current).toBe(0);
    });
  });

  describe('when enabled (enabled=true)', () => {
    beforeEach(() => {
      // All enabled tests need a valid map ref to start the RAF loop
      scanMapRef.current = { triggerRepaint: vi.fn() };
    });

    it('starts RAF loop', () => {
      renderHook(() => useScannerTime(true));
      expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it('schedules a second RAF frame after the first tick', () => {
      renderHook(() => useScannerTime(true));
      expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
      tickRaf(16);
      expect(window.requestAnimationFrame).toHaveBeenCalledTimes(2);
    });

    it('updates scanTimeRef each frame with elapsed time from start', () => {
      renderHook(() => useScannerTime(true));
      // First frame at t=1000ms + 16ms = 1016ms → elapsed = 1016 - 1000 = 16ms = 0.016s
      tickRaf(16);
      expect(scanTimeRef.current).toBeCloseTo(0.016, 3);
      // Second frame: 1016ms + 16ms = 1032ms → elapsed = 1032 - 1000 = 32ms = 0.032s
      tickRaf(16);
      expect(scanTimeRef.current).toBeCloseTo(0.032, 3);
    });

    it('calls triggerRepaint on scanMapRef when available', () => {
      const triggerRepaint = vi.fn();
      scanMapRef.current = { triggerRepaint };
      renderHook(() => useScannerTime(true));
      // First frame should call triggerRepaint
      tickRaf(16);
      expect(triggerRepaint).toHaveBeenCalled();
    });

    it('calls triggerRepaint immediately on mount (kick-start)', () => {
      const triggerRepaint = vi.fn();
      scanMapRef.current = { triggerRepaint };
      renderHook(() => useScannerTime(true));
      // The first triggerRepaint() is called synchronously in the effect before RAF
      expect(triggerRepaint).toHaveBeenCalledTimes(1);
    });

    it('does not throw when scanMapRef is null', () => {
      scanMapRef.current = null;
      expect(() => {
        renderHook(() => useScannerTime(true));
      }).not.toThrow();
    });
  });

  describe('cleanup on unmount', () => {
    beforeEach(() => {
      scanMapRef.current = { triggerRepaint: vi.fn() };
    });

    it('cancels RAF on unmount', () => {
      const { unmount } = renderHook(() => useScannerTime(true));
      const spy = vi.spyOn(window, 'cancelAnimationFrame');
      unmount();
      expect(spy).toHaveBeenCalled();
    });

    it('resets scanTimeRef to 0 on unmount', () => {
      scanTimeRef.current = 99;
      const { unmount } = renderHook(() => useScannerTime(true));
      tickRaf(16);
      unmount();
      expect(scanTimeRef.current).toBe(0);
    });
  });
});
