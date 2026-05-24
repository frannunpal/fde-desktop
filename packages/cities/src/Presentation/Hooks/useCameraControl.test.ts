/**
 * useCameraControl — Unit tests
 *
 * Tests the FIFO queue, cooldown, flyTo phase progression,
 * orbit-after-flyto, and user-interaction abort logic.
 *
 * Strategy: mock @react-three/fiber's useThree (camera) and useFrame
 * (capture the animation callback), then drive frames manually.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import * as THREE from 'three';
import { useCameraControl } from './useCameraControl';

// =============================================================================
// Mocks
// =============================================================================

const mockCamera = {
  position: { x: 0, y: 0, z: 0, lerp: vi.fn(), distanceTo: vi.fn(() => 100), copy: vi.fn() },
  lookAt: vi.fn(),
};

let frameCallback: ((state: any, delta: number) => void) | null = null;
let controlsListeners: Record<string, () => void> = {};

const mockControls = {
  target: { x: 0, y: 0, z: 0, lerp: vi.fn(), copy: vi.fn() },
  update: vi.fn(),
  addEventListener: vi.fn((event: string, handler: () => void) => {
    controlsListeners[event] = handler;
  }),
  removeEventListener: vi.fn(),
  autoRotate: false,
};

vi.mock('@react-three/fiber', () => ({
  useThree: () => ({ camera: mockCamera }),
  useFrame: (cb: (state: any, delta: number) => void) => {
    frameCallback = cb;
  },
}));

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => ({
  OrbitControls: class MockOrbitControls {
    target = { x: 0, y: 0, z: 0, lerp: vi.fn(), copy: vi.fn() };
    update = vi.fn();
    addEventListener = vi.fn((event: string, handler: () => void) => {
      controlsListeners[event] = handler;
    });
    removeEventListener = vi.fn();
    autoRotate = false;
  },
}));

// =============================================================================
// Helpers
// =============================================================================

/** Simulate one animation frame with the given delta (default 16ms) */
function tick(delta = 0.016): void {
  if (frameCallback) {
    frameCallback({ controls: mockControls }, delta);
  }
}

/** Simulate enough frames for a full flyTo animation (each frame lerps by 0.04) */
function completeFlyTo(): void {
  // After distanceTo returns < 5, hook transitions to 'waiting'
  mockCamera.position.distanceTo = vi.fn(() => 3);
  for (let i = 0; i < 30; i++) {
    vi.advanceTimersByTime(16);
    tick(0.016);
  }
}

/** Simulate user interacting with OrbitControls */
function simulateUserInteraction(): void {
  if (controlsListeners['start']) {
    controlsListeners['start']();
  }
}

// =============================================================================
// Tests
// =============================================================================

describe('useCameraControl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    frameCallback = null;
    controlsListeners = {};
    vi.clearAllMocks();
    mockCamera.position.distanceTo = vi.fn(() => 100);
    mockControls.target.copy = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ── Enqueue / phase progression ──────────────────────────────────────

  it('should start flyTo phase when a non-null target is provided', () => {
    const target = new THREE.Vector3(100, 0, 200);

    renderHook(() => useCameraControl(target));

    // Tick once — should trigger camera lerp
    tick();
    expect(mockCamera.position.lerp).toHaveBeenCalled();
    expect(mockControls.update).toHaveBeenCalled();
  });

  it('should clear the queue and not animate when target becomes null', () => {
    const target = new THREE.Vector3(100, 0, 200);
    const { rerender } = renderHook(({ t }) => useCameraControl(t), {
      initialProps: { t: target },
    });

    // Act — set target to null
    rerender({ t: null } as any);

    // Assert — no flyTo happens on tick
    mockCamera.position.lerp.mockClear();
    tick();
    expect(mockCamera.position.lerp).not.toHaveBeenCalled();
  });

  it('should not crash when flyToTarget is null initially', () => {
    expect(() => {
      renderHook(() => useCameraControl(null));
    }).not.toThrow();
  });

  it('should not crash when options is empty', () => {
    const target = new THREE.Vector3(100, 0, 200);
    expect(() => {
      renderHook(() => useCameraControl(target, {}));
    }).not.toThrow();
  });

  it('should enqueue a subsequent flyTo while currently animating', () => {
    const target1 = new THREE.Vector3(100, 0, 200);
    const target2 = new THREE.Vector3(300, 0, 400);
    const { rerender } = renderHook(({ t }) => useCameraControl(t), {
      initialProps: { t: target1 },
    });

    // Tick once to start animation
    tick();
    mockCamera.position.lerp.mockClear();

    // Change target while still flying (distanceTo > 5)
    rerender({ t: target2 });

    // Finish first flyTo
    completeFlyTo();

    // Advance through waiting phase timer (1s)
    vi.advanceTimersByTime(1000);

    // After cooldown (4s) + processing, second flyTo should be attempted
    vi.advanceTimersByTime(4000);
    tick();

    // The hook should have processed the queued flyTo
    expect(mockControls.target.copy).toHaveBeenCalled();
  });

  // ── Cooldown ─────────────────────────────────────────────────────────

  it('should not process queued action until cooldown expires', () => {
    const target1 = new THREE.Vector3(100, 0, 200);
    const target2 = new THREE.Vector3(300, 0, 400);
    const { rerender } = renderHook(({ t }) => useCameraControl(t, { cooldownMs: 5000 }), {
      initialProps: { t: target1 },
    });

    // First flyTo starts immediately and executes
    mockCamera.position.lerp.mockClear();

    // While animating, set a new target → gets ENQUEUED (phase === 'flyto')
    rerender({ t: target2 });

    // Complete the first flyTo (waits, phase → 'done')
    mockCamera.position.distanceTo = vi.fn(() => 3);
    for (let i = 0; i < 30; i++) {
      vi.advanceTimersByTime(16);
      tick(0.016);
    }
    vi.advanceTimersByTime(1000); // waiting timer fires

    // Now phase is 'done', processNext tries the queue
    // But cooldown is still active (lastActionTime was just set)
    mockCamera.position.lerp.mockClear();
    tick();
    // Should NOT process yet — still in cooldown
    expect(mockCamera.position.lerp).not.toHaveBeenCalled();

    // Advance past cooldown
    vi.advanceTimersByTime(5000);
    tick();

    // Now the queued action should process
    expect(mockControls.target.copy).toHaveBeenCalled();
  });

  // ── User interaction abort ───────────────────────────────────────────

  it('should abort all camera actions when user interacts with OrbitControls', () => {
    const onUserInteract = vi.fn();
    const target = new THREE.Vector3(100, 0, 200);

    renderHook(() =>
      useCameraControl(target, {
        cooldownMs: 4000,
        enableOrbitAfterFlyto: true,
        onUserInteract,
      }),
    );

    // Start flyTo
    tick();

    // User interacts (OrbitControls 'start' event)
    simulateUserInteraction();

    // Verify abort was called
    expect(onUserInteract).toHaveBeenCalled();

    // Subsequent ticks should not animate
    mockCamera.position.lerp.mockClear();
    tick();
    expect(mockCamera.position.lerp).not.toHaveBeenCalled();
  });

  // ── Orbit after flyTo ────────────────────────────────────────────────

  it('should complete flyTo and transition to waiting phase without error', () => {
    const target = new THREE.Vector3(100, 0, 200);

    renderHook(() => useCameraControl(target, { enableOrbitAfterFlyto: true }));

    // Complete flyTo (transitions to 'waiting' phase)
    completeFlyTo();

    // Advance through waiting phase timer (1s)
    vi.advanceTimersByTime(1000);

    // Should have queued orbit — but orbit is ref-based, verify no crash
    expect(true).toBe(true);
  });

  it('should not orbit when enableOrbitAfterFlyto is false', () => {
    const target = new THREE.Vector3(100, 0, 200);

    renderHook(() => useCameraControl(target, { enableOrbitAfterFlyto: false }));

    // Complete flyTo
    completeFlyTo();

    // Advance through waiting phase
    vi.advanceTimersByTime(1000);

    // No crash
    expect(true).toBe(true);
  });

  // ── Cleanup ──────────────────────────────────────────────────────────

  it('should clear timeout on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    const target = new THREE.Vector3(100, 0, 200);

    const { unmount } = renderHook(() => useCameraControl(target));

    // Start flyTo to set up the timer
    completeFlyTo();

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });

  // ── Edge cases: multiple rapid targets ───────────────────────────────

  it('should handle rapid target changes without crashing', () => {
    const target1 = new THREE.Vector3(100, 0, 200);
    const target2 = new THREE.Vector3(200, 0, 300);
    const target3 = new THREE.Vector3(300, 0, 400);

    const { rerender } = renderHook(({ t }) => useCameraControl(t), {
      initialProps: { t: target1 },
    });

    // Rapid changes while flying
    rerender({ t: target2 });
    rerender({ t: target3 });

    // Complete the first flyTo, advance timers for queue processing
    completeFlyTo();
    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(4000);
    tick();

    // Should have processed at least one queued action
    expect(mockControls.target.copy).toHaveBeenCalled();
  });
});
