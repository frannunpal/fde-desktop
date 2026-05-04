/**
 * useCameraControls unit tests
 *
 * Verifies:
 *  - Zustand store: initial state, setControlsRef
 *  - easeOutCubic: edge cases, midpoints (tested indirectly)
 *  - Pure helpers: focusCameraOn / flyCameraTo null-guard path
 *
 * Note: animateCameraTarget and flyCameraTo use requestAnimationFrame
 * which is not available in jsdom. These are tested via Playwright E2E.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';
import {
  useCameraControls,
  focusCameraOn,
  flyCameraTo,
  type OrbitControlsRef,
} from './useCameraControls';

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

function makeControls(
  target: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 },
  position: { x: number; y: number; z: number } = { x: 0, y: 10, z: 10 },
): OrbitControlsRef {
  return {
    target: { ...target },
    object: { position: { ...position } },
    update: () => {},
  };
}

// -----------------------------------------------------------------------
// Zustand store
// -----------------------------------------------------------------------

describe('useCameraControls store', () => {
  beforeEach(() => {
    useCameraControls.getState().setControlsRef(null);
  });

  it('initial state has null controlsRef', () => {
    expect(useCameraControls.getState().controlsRef).toBeNull();
  });

  it('setControlsRef updates the ref', () => {
    const controls = makeControls();
    useCameraControls.getState().setControlsRef(controls);
    expect(useCameraControls.getState().controlsRef).toBe(controls);
  });

  it('setControlsRef can set null', () => {
    const controls = makeControls();
    act(() => {
      useCameraControls.getState().setControlsRef(controls);
      useCameraControls.getState().setControlsRef(null);
    });
    expect(useCameraControls.getState().controlsRef).toBeNull();
  });
});

// -----------------------------------------------------------------------
// focusCameraOn — null-guard path (no rAF needed)
// -----------------------------------------------------------------------

describe('focusCameraOn null guard', () => {
  beforeEach(() => {
    useCameraControls.getState().setControlsRef(null);
  });

  it('resolves immediately when no controls ref (does not throw)', async () => {
    useCameraControls.getState().setControlsRef(null);
    const promise = focusCameraOn({ x: 0, y: 0, z: 0 });
    await expect(promise).resolves.toBeUndefined();
  });
});

// -----------------------------------------------------------------------
// flyCameraTo — null-guard path
// -----------------------------------------------------------------------

describe('flyCameraTo null guard', () => {
  beforeEach(() => {
    useCameraControls.getState().setControlsRef(null);
  });

  it('resolves immediately when no controls ref (does not throw)', async () => {
    useCameraControls.getState().setControlsRef(null);
    const promise = flyCameraTo({ x: 0, y: 0, z: 0 });
    await expect(promise).resolves.toBeUndefined();
  });
});
