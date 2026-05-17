/**
 * useTheatreAnimation Tests
 *
 * Tests the playback/animation hook that manages timeOfDay via requestAnimationFrame.
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTheatreAnimation } from './useTheatreAnimation';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// =============================================================================
// RAF mock — synchronous control over requestAnimationFrame
// =============================================================================

type RafCallback = (timestamp: number) => void;
let rafCallbacks: Array<{ cb: RafCallback; id: number }> = [];
let rafIdCounter = 0;
let now = 0;

beforeEach(() => {
  rafCallbacks = [];
  rafIdCounter = 0;
  now = 0;

  vi.stubGlobal('requestAnimationFrame', (cb: RafCallback) => {
    rafIdCounter++;
    rafCallbacks.push({ cb, id: rafIdCounter });
    return rafIdCounter;
  });

  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    rafCallbacks = rafCallbacks.filter(e => e.id !== id);
  });

  vi.stubGlobal('performance', { now: () => now });

  // Reset store to default state before each test
  useCitiesStore.getState().reset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Advance the animation loop by `frames` frames, each `intervalMs` apart.
 * Returns the number of frames that actually ran.
 */
function advanceFrames(frames: number, intervalMs = 16): number {
  let executed = 0;
  for (let f = 0; f < frames; f++) {
    const pending = [...rafCallbacks];
    rafCallbacks = [];
    for (const { cb } of pending) {
      now += intervalMs;
      cb(now);
      executed++;
    }
  }
  return executed;
}

// =============================================================================
// Suite
// =============================================================================

describe('useTheatreAnimation()', () => {
  it('returns default state (not playing, timeOfDay from store)', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.timeOfDay).toBe(9.5);
  });

  it('play() starts the animation loop', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });
    expect(result.current.isPlaying).toBe(true);
    // Should have queued a RAF callback
    expect(rafCallbacks.length).toBeGreaterThanOrEqual(1);
  });

  it('pause() stops the animation loop', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });
    expect(result.current.isPlaying).toBe(true);
    expect(rafCallbacks.length).toBe(1);

    act(() => {
      result.current.pause();
    });
    expect(result.current.isPlaying).toBe(false);
    // RAF queue should be empty
    expect(rafCallbacks.length).toBe(0);
  });

  it('reset() pauses and sets time to default (9.5)', () => {
    // First change the time to something else
    act(() => {
      useCitiesStore.getState().setTimeOfDay(18);
    });

    const { result } = renderHook(() => useTheatreAnimation());
    expect(result.current.timeOfDay).toBe(18);

    act(() => {
      result.current.play();
    });
    expect(result.current.isPlaying).toBe(true);

    act(() => {
      result.current.reset();
    });
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.timeOfDay).toBe(9.5);
  });

  it('play() sets useRealTime to false', () => {
    // Start from real-time mode to verify play switches to manual
    act(() => {
      useCitiesStore.getState().setUseRealTime(true);
    });
    expect(useCitiesStore.getState().useRealTime).toBe(true);

    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });
    expect(useCitiesStore.getState().useRealTime).toBe(false);
  });

  it('reset() keeps useRealTime as false', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });
    expect(useCitiesStore.getState().useRealTime).toBe(false);

    act(() => {
      result.current.reset();
    });
    expect(useCitiesStore.getState().useRealTime).toBe(false);
  });

  it('play is idempotent — second call does not queue another RAF', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });
    expect(rafCallbacks.length).toBe(1);

    act(() => {
      result.current.play();
    });
    // Should still be 1 since already playing
    expect(rafCallbacks.length).toBe(1);
  });

  it('pause is idempotent — second call does not throw', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    expect(() => {
      act(() => {
        result.current.pause();
      });
      act(() => {
        result.current.pause();
      });
    }).not.toThrow();
  });

  it('animation advances timeOfDay over multiple frames', () => {
    const { result } = renderHook(() => useTheatreAnimation());

    act(() => {
      result.current.play();
    });
    const initialTime = result.current.timeOfDay; // 12

    // Advance 100 frames (~1.6s of real time = ~1.6 minutes in-app)
    act(() => {
      advanceFrames(100);
    });

    // time should have increased
    expect(result.current.timeOfDay).toBeGreaterThan(initialTime);
  });

  it('time wraps around at 24', () => {
    // Set time to just before midnight
    act(() => {
      useCitiesStore.getState().setTimeOfDay(23.9);
    });

    const { result } = renderHook(() => useTheatreAnimation());
    act(() => {
      result.current.play();
    });

    // Advance enough frames to wrap past 24
    act(() => {
      advanceFrames(200);
    });

    // Should be wrapped around (< initial time of 23.9)
    const wrappedTime = result.current.timeOfDay;
    expect(wrappedTime).toBeGreaterThanOrEqual(0);
    expect(wrappedTime).toBeLessThan(23.9); // wrapped past midnight
  });

  it('isPlaying stays false after pause even if RAF fires', () => {
    const { result } = renderHook(() => useTheatreAnimation());

    act(() => {
      result.current.play();
    });
    act(() => {
      result.current.pause();
    });

    // Even if a stale RAF fires (shouldn't happen due to cancelAnimationFrame),
    // isPlaying must remain false
    advanceFrames(1);
    expect(result.current.isPlaying).toBe(false);
  });

  it('time advances by correct amount per frame at 60fps', () => {
    const { result } = renderHook(() => useTheatreAnimation());
    // Simulate realistic browser uptime
    now = 1000;
    act(() => {
      result.current.play();
    });

    const timeBefore = result.current.timeOfDay;

    // 1 frame at 16ms
    act(() => {
      advanceFrames(1, 16);
    });

    const hoursPerMs = 24 / 240_000;
    // After 1 frame at 16ms: elapsed = (1000+16) - (1000-16) = 32ms... 
    // Actually with the mock: play() sets lastFrameRef = performance.now() - 16 = now - 16 = 984
    // First RAF fires at now=1016. elapsed = 1016 - 984 = 32.
    // So it advances by (32/240000)*24 = 0.0032 hours
    // For 16ms of real time, the expected advance is (16/240000)*24
    const expectedAdvance = 16 * hoursPerMs;
    const timeAfter = result.current.timeOfDay;

    // After the first frame, elapsed ≈ 32 (due to -16 offset), but subsequent
    // frames are exactly 16ms each. The cumulative advance should be
    // proportional to the total elapsed time.
    expect(timeAfter - timeBefore).toBeCloseTo(expectedAdvance, 4);
  });
});
