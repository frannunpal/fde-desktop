/**
 * useCameraControls
 *
 * Global hook for camera manipulation.
 * Exposes orbit controls ref for programmatic camera movements.
 */

import { create } from 'zustand';

// Minimal OrbitControls interface we need
export interface OrbitControlsRef {
  target: { x: number; y: number; z: number };
  object: { position: { x: number; y: number; z: number } };
  update(): void;
}

interface CameraControlsState {
  controlsRef: OrbitControlsRef | null;
  setControlsRef: (ref: OrbitControlsRef | null) => void;
}

export const useCameraControls = create<CameraControlsState>(set => ({
  controlsRef: null,
  setControlsRef: ref => set({ controlsRef: ref }),
}));

/**
 * Ease-out cubic for smooth deceleration.
 */
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Animate camera target to a new position over durationMs.
 * Uses ease-out cubic for smooth deceleration.
 */
export function animateCameraTarget(
  controls: OrbitControlsRef,
  targetPosition: { x: number; y: number; z: number },
  durationMs: number = 400,
): Promise<void> {
  return new Promise(resolve => {
    const startPos = {
      x: controls.target.x,
      y: controls.target.y,
      z: controls.target.z,
    };
    const startTime = performance.now();

    function tick(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const ease = easeOutCubic(t);

      controls.target.x = startPos.x + (targetPosition.x - startPos.x) * ease;
      controls.target.y = startPos.y + (targetPosition.y - startPos.y) * ease;
      controls.target.z = startPos.z + (targetPosition.z - startPos.z) * ease;
      controls.update();

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(tick);
  });
}

/**
 * Focus camera on a world position (legacy: only moves target).
 * @deprecated Use flyCameraTo for full camera movement.
 */
export function focusCameraOn(
  targetPosition: { x: number; y: number; z: number },
  durationMs: number = 400,
): Promise<void> {
  const controls = useCameraControls.getState().controlsRef;
  if (!controls) {
    console.warn('[useCameraControls] No controls ref available');
    return Promise.resolve();
  }
  return animateCameraTarget(controls, targetPosition, durationMs);
}

/**
 * Fly camera to a world position, animating BOTH target and camera position.
 * The camera moves to look at the object from a comfortable viewing distance.
 *
 * @param targetPosition - World position to focus on
 * @param durationMs - Animation duration (default 600ms)
 * @param distance - Distance from target to position camera (default: auto-calculate)
 */
export function flyCameraTo(
  targetPosition: { x: number; y: number; z: number },
  durationMs: number = 600,
  distance?: number,
): Promise<void> {
  const controls = useCameraControls.getState().controlsRef;
  if (!controls) {
    console.warn('[useCameraControls] No controls ref available');
    return Promise.resolve();
  }

  return new Promise(resolve => {
    // Current camera state - captured in closure, controls is verified non-null above
    const startPos = {
      x: controls.object.position.x,
      y: controls.object.position.y,
      z: controls.object.position.z,
    };
    const startTarget = {
      x: controls.target.x,
      y: controls.target.y,
      z: controls.target.z,
    };

    // Calculate current distance to target
    const currentDist = Math.sqrt(
      Math.pow(startPos.x - startTarget.x, 2) +
        Math.pow(startPos.y - startTarget.y, 2) +
        Math.pow(startPos.z - startTarget.z, 2),
    );

    // Use provided distance or preserve current perspective distance
    const finalDistance = distance ?? Math.max(currentDist, 50);

    // Calculate end camera position: offset from target maintaining current elevation angle
    // This preserves the camera's viewing angle while moving to the new target
    const currentDir = {
      x: (startPos.x - startTarget.x) / (currentDist || 1),
      y: (startPos.y - startTarget.y) / (currentDist || 1),
      z: (startPos.z - startTarget.z) / (currentDist || 1),
    };

    const endPos = {
      x: targetPosition.x + currentDir.x * finalDistance,
      y: targetPosition.y + currentDir.y * finalDistance,
      z: targetPosition.z + currentDir.z * finalDistance,
    };

    const startTime = performance.now();

    // Capture controls reference for the closure - TypeScript needs this for null safety
    const controlsRef = controls;

    function tick(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const ease = easeOutCubic(t);

      // Animate both target and position simultaneously
      controlsRef.target.x = startTarget.x + (targetPosition.x - startTarget.x) * ease;
      controlsRef.target.y = startTarget.y + (targetPosition.y - startTarget.y) * ease;
      controlsRef.target.z = startTarget.z + (targetPosition.z - startTarget.z) * ease;

      controlsRef.object.position.x = startPos.x + (endPos.x - startPos.x) * ease;
      controlsRef.object.position.y = startPos.y + (endPos.y - startPos.y) * ease;
      controlsRef.object.position.z = startPos.z + (endPos.z - startPos.z) * ease;

      controlsRef.update();

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(tick);
  });
}
