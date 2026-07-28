import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useOrbitCamera } from './useOrbitCamera';

// ============================================================================
// Fake map
// ============================================================================

function makeMap({ moving = false }: { moving?: boolean } = {}) {
  const listeners: Record<string, Set<() => void>> = {};
  const onceListeners: Record<string, Set<() => void>> = {};
  let bearing = 0;
  return {
    getBearing: () => bearing,
    easeTo: vi.fn(({ bearing: b }: { bearing: number }) => {
      bearing = b;
    }),
    isMoving: vi.fn(() => moving),
    on: vi.fn((event: string, cb: () => void) => {
      listeners[event] ??= new Set();
      listeners[event].add(cb);
    }),
    once: vi.fn((event: string, cb: () => void) => {
      onceListeners[event] ??= new Set();
      onceListeners[event].add(cb);
    }),
    off: vi.fn((event: string, cb: () => void) => {
      listeners[event]?.delete(cb);
      onceListeners[event]?.delete(cb);
    }),
    emit: (event: string) => {
      listeners[event]?.forEach(cb => cb());
      onceListeners[event]?.forEach(cb => cb());
      onceListeners[event]?.clear();
    },
  };
}

// ============================================================================
// Tests
// ============================================================================

describe('useOrbitCamera', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('does not start RAF when active=false', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, false, vi.fn()));
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it('registers user input listeners when active=true', () => {
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, vi.fn()));
    // dragstart = left drag, rotatestart/pitchstart = right drag
    expect(map.on).toHaveBeenCalledWith('dragstart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('rotatestart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('pitchstart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('touchstart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('wheel', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('dblclick', expect.any(Function));
  });

  it('does NOT register mousedown as a user input event', () => {
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, vi.fn()));
    const mousedownCalls = (map.on as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([event]: [string]) => event === 'mousedown',
    );
    expect(mousedownCalls).toHaveLength(0);
  });

  it('calls onUserInteraction and stops orbit on rotatestart (right-button drag)', () => {
    const onUserInteraction = vi.fn();
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, onUserInteraction));
    map.emit('rotatestart');
    expect(onUserInteraction).toHaveBeenCalledOnce();
  });

  it('calls onUserInteraction and stops orbit on pitchstart (right-button drag)', () => {
    const onUserInteraction = vi.fn();
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, onUserInteraction));
    map.emit('pitchstart');
    expect(onUserInteraction).toHaveBeenCalledOnce();
  });

  it('removes listeners and cancels RAF on unmount', () => {
    const cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame');
    const map = makeMap();
    const { unmount } = renderHook(() => useOrbitCamera(map, true, vi.fn()));
    unmount();
    expect(map.off).toHaveBeenCalledWith('dragstart', expect.any(Function));
    expect(cancelSpy).toHaveBeenCalled();
  });

  it('calls onUserInteraction and stops orbit on dragstart', () => {
    const onUserInteraction = vi.fn();
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, onUserInteraction));
    map.emit('dragstart');
    expect(onUserInteraction).toHaveBeenCalledOnce();
    // A second event must NOT call it again (cancelled flag)
    map.emit('dragstart');
    expect(onUserInteraction).toHaveBeenCalledOnce();
  });

  it('does NOT cancel orbit on a plain mousedown (click reaches deck.gl)', () => {
    const onUserInteraction = vi.fn();
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, onUserInteraction));
    map.emit('mousedown');
    expect(onUserInteraction).not.toHaveBeenCalled();
  });

  it('does nothing when mapInstance is null', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    renderHook(() => useOrbitCamera(null, true, vi.fn()));
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it('starts RAF immediately when map is not moving', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeMap({ moving: false });
    renderHook(() => useOrbitCamera(map, true, vi.fn()));
    expect(map.once).not.toHaveBeenCalledWith('moveend', expect.any(Function));
    expect(rafSpy).toHaveBeenCalled();
  });

  it('defers RAF until moveend when map is moving (flyTo in progress)', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeMap({ moving: true });
    renderHook(() => useOrbitCamera(map, true, vi.fn()));
    // RAF must NOT start yet — flyTo is still running
    expect(rafSpy).not.toHaveBeenCalled();
    expect(map.once).toHaveBeenCalledWith('moveend', expect.any(Function));
    // Simulate flyTo completing
    map.emit('moveend');
    expect(rafSpy).toHaveBeenCalled();
  });

  it('onUserInteraction is called exactly once per drag — not on subsequent events', () => {
    // Regression: if onUserInteraction is a no-op, orbit restarts immediately.
    // The caller MUST pass a callback that actually disables orbit (e.g. selectBuilding(null))
    // so active becomes false and the effect does not re-run.
    const onUserInteraction = vi.fn();
    const map = makeMap();
    renderHook(() => useOrbitCamera(map, true, onUserInteraction));
    map.emit('dragstart');
    map.emit('wheel');
    map.emit('touchstart');
    // cancelled=true after first event — subsequent events must NOT fire callback again
    expect(onUserInteraction).toHaveBeenCalledOnce();
  });

  it('does not start RAF after moveend if cancelled before it fires', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeMap({ moving: true });
    const { unmount } = renderHook(() => useOrbitCamera(map, true, vi.fn()));
    expect(rafSpy).not.toHaveBeenCalled();
    unmount();
    // moveend fires after unmount — RAF must still not start
    map.emit('moveend');
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
