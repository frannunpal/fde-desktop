/**
 * useWSADCameraMovement - WSAD + Q/E camera translation while OrbitControls is dragged.
 *
 * Mounts inside <Canvas>: requires useFrame + useThree.
 * Translates camera and controls.target by the same delta so the orbit pivot
 * follows the eye. Step size is proportional to camera-to-target distance
 * so the speed feels consistent at any zoom level.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Camera } from 'three';

/**
 * Minimal duck-typed shape of OrbitControls we need. Avoids a hard import
 * of `three-stdlib`, which is a transitive dep of `@react-three/drei` and
 * not declared in this package.
 */
export interface OrbitControlsLike {
  target: Vector3;
  update(): void;
  addEventListener(event: 'start' | 'end', cb: () => void): void;
  removeEventListener(event: 'start' | 'end', cb: () => void): void;
}

export interface UseWSADCameraMovementOptions {
  controlsRef: RefObject<OrbitControlsLike | null>;
  /** Only translate while OrbitControls is being dragged. Default true. */
  requireDragging?: boolean;
  /** Speed as fraction of distance-to-target per second. Default 1.5. */
  speedFactor?: number;
}

type Keys = { w: boolean; a: boolean; s: boolean; d: boolean; q: boolean; e: boolean };

const KEY_SET: ReadonlyArray<keyof Keys> = ['w', 'a', 's', 'd', 'q', 'e'];

function isTextInputTarget(t: EventTarget | null): boolean {
  if (t instanceof HTMLInputElement) return true;
  if (t instanceof HTMLTextAreaElement) return true;
  if (t instanceof HTMLElement && t.isContentEditable) return true;
  return false;
}

const WORLD_UP = new Vector3(0, 1, 0);

/**
 * Compute the ground-projected forward and right basis from a camera.
 * Returns null if the camera is looking straight up/down (degenerate).
 */
export function computeGroundBasis(camera: Camera): { forward: Vector3; right: Vector3 } | null {
  const forward = new Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  if (forward.lengthSq() < 1e-6) return null;
  forward.normalize();
  const right = new Vector3().crossVectors(forward, WORLD_UP).normalize();
  return { forward, right };
}

export function useWSADCameraMovement({
  controlsRef,
  requireDragging = true,
  speedFactor = 1.5,
}: UseWSADCameraMovementOptions): void {
  const camera = useThree(s => s.camera);
  const keys = useRef<Keys>({ w: false, a: false, s: false, d: false, q: false, e: false });
  const dragging = useRef(false);

  useEffect(() => {
    const setKey = (e: KeyboardEvent, value: boolean) => {
      if (isTextInputTarget(e.target)) return;
      const k = e.key.toLowerCase() as keyof Keys;
      if (KEY_SET.includes(k)) keys.current[k] = value;
    };
    const down = (e: KeyboardEvent) => setKey(e, true);
    const up = (e: KeyboardEvent) => setKey(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const ctl = controlsRef.current;
    if (!ctl) return;
    const onStart = () => {
      dragging.current = true;
    };
    const onEnd = () => {
      dragging.current = false;
    };
    ctl.addEventListener('start', onStart);
    ctl.addEventListener('end', onEnd);
    return () => {
      ctl.removeEventListener('start', onStart);
      ctl.removeEventListener('end', onEnd);
    };
  }, [controlsRef]);

  const delta = useRef(new Vector3());

  useFrame((_state, dt) => {
    const ctl = controlsRef.current;
    if (!ctl) return;
    if (requireDragging && !dragging.current) return;

    const k = keys.current;
    if (!k.w && !k.s && !k.a && !k.d && !k.q && !k.e) return;

    const basis = computeGroundBasis(camera);
    if (!basis) return;

    const distance = camera.position.distanceTo(ctl.target);
    const step = distance * speedFactor * dt;

    delta.current.set(0, 0, 0);
    if (k.w) delta.current.addScaledVector(basis.forward, step);
    if (k.s) delta.current.addScaledVector(basis.forward, -step);
    if (k.d) delta.current.addScaledVector(basis.right, step);
    if (k.a) delta.current.addScaledVector(basis.right, -step);
    if (k.e) delta.current.y += step;
    if (k.q) delta.current.y -= step;

    camera.position.add(delta.current);
    ctl.target.add(delta.current);
    ctl.update();
  });
}
