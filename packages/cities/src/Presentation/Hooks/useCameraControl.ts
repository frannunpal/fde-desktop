/**
 * useCameraControl — Hook for managing Three.js camera movements
 *
 * Features:
 * - FIFO queue of camera actions (flyTo, orbit) with configurable cooldown
 * - User input (OrbitControls interaction) immediately clears the queue
 * - When interrupted, camera stays at the position the user left it
 * - After flyTo completes, optionally performs a single orbit
 *
 * Usage: call inside <Canvas> (needs R3F context via useThree/useFrame)
 */

import { useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ============================================================================
// Types
// ============================================================================

export type CameraAction = 'flyto' | 'orbit';

export interface CameraControlOptions {
  /** Cooldown in ms between automatic camera actions (default: 4000) */
  cooldownMs?: number;
  /** Whether to perform a single orbit after flyTo completes (default: true) */
  enableOrbitAfterFlyto?: boolean;
  /** Callback when user takes control of the camera */
  onUserInteract?: () => void;
}

interface QueuedAction {
  type: CameraAction;
  target: THREE.Vector3;
  addedAt: number;
}

// ============================================================================
// Hook
// ============================================================================

export function useCameraControl(
  flyToTarget: THREE.Vector3 | null,
  options: CameraControlOptions = {},
) {
  const { camera } = useThree();
  const { cooldownMs = 4000, enableOrbitAfterFlyto = true, onUserInteract } = options;

  // ── Refs ────────────────────────────────────────────────────────────────
  const actionQueueRef = useRef<QueuedAction[]>([]);
  const userInteractedRef = useRef(false);
  const lastActionTimeRef = useRef(0);
  const phaseRef = useRef<'idle' | 'flyto' | 'waiting' | 'orbiting' | 'done'>('idle');
  const orbitAngleRef = useRef(0);
  const waitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const listenersAttachedRef = useRef(false);
  /** The target of the currently executing action (stored separately from queue) */
  const currentTargetRef = useRef<THREE.Vector3>(new THREE.Vector3());

  // ── Enqueue flyTo when target changes ──────────────────────────────────
  useEffect(() => {
    if (!flyToTarget) {
      actionQueueRef.current = [];
      phaseRef.current = 'idle';
      return;
    }

    // Reset user-interaction flag: a programmatic flyTo is starting,
    // so the click that triggered it should not abort the resulting animation.
    userInteractedRef.current = false;

    const target = flyToTarget.clone();

    if (phaseRef.current !== 'idle' && phaseRef.current !== 'done') {
      // Currently animating: enqueue for later
      actionQueueRef.current.push({
        type: 'flyto',
        target,
        addedAt: performance.now(),
      });
    } else {
      // Idle: start immediately
      phaseRef.current = 'flyto';
      currentTargetRef.current.copy(target);
      lastActionTimeRef.current = performance.now();
    }
  }, [flyToTarget]);

  // ── Process next queued action ─────────────────────────────────────────
  const processNext = useCallback(() => {
    if (actionQueueRef.current.length === 0) return;

    // Check cooldown
    if (performance.now() - lastActionTimeRef.current < cooldownMs) return;

    const action = actionQueueRef.current.shift()!;

    if (action.type === 'flyto') {
      phaseRef.current = 'flyto';
      currentTargetRef.current.copy(action.target);
    } else if (action.type === 'orbit') {
      phaseRef.current = 'orbiting';
      currentTargetRef.current.copy(action.target);
      orbitAngleRef.current = 0;
    }

    lastActionTimeRef.current = performance.now();
  }, [cooldownMs]);

  // ── Abort all camera actions (user took control) ───────────────────────
  const abort = useCallback(() => {
    userInteractedRef.current = true;
    phaseRef.current = 'done';
    actionQueueRef.current = [];
    if (controlsRef.current) controlsRef.current.autoRotate = false;
    if (waitTimerRef.current) {
      clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    onUserInteract?.();
  }, [onUserInteract]);

  // ── Animation frame ────────────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/immutability
  useFrame(state => {
    const controls = (state as any).controls as OrbitControls | undefined;
    if (!controls) return;

    controlsRef.current = controls;

    // Attach OrbitControls 'start' listener once
    if (!listenersAttachedRef.current) {
      controls.addEventListener('start', abort);
      listenersAttachedRef.current = true;
    }

    // Try to process next queued action when idle/done
    if (phaseRef.current === 'idle' || phaseRef.current === 'done') {
      processNext();
    }

    // If user has interacted, skip all automatic animation
    if (userInteractedRef.current) return;

    const target = currentTargetRef.current;
    // If target is at origin and no action is running, nothing to do
    if (target.lengthSq() === 0 && phaseRef.current === 'idle') return;

    const offset = new THREE.Vector3(0, 100, -200);
    const targetPos = new THREE.Vector3().copy(target).add(offset);

    // ══════════════════════════════════════════════════════════════════
    // FLYTO PHASE
    // ══════════════════════════════════════════════════════════════════
    if (phaseRef.current === 'flyto') {
      const speed = 0.04;

      camera.position.lerp(targetPos, speed);

      controls.target.lerp(target, speed);
      controls.update();

      if (camera.position.distanceTo(targetPos) < 5) {
        phaseRef.current = 'waiting';
        const capturedTarget = target.clone();
        waitTimerRef.current = setTimeout(() => {
          if (!userInteractedRef.current) {
            if (enableOrbitAfterFlyto) {
              actionQueueRef.current.push({
                type: 'orbit',
                target: capturedTarget,
                addedAt: performance.now(),
              });
            }
            phaseRef.current = 'done';
          }
        }, 1000);
      }
      return;
    }

    // ══════════════════════════════════════════════════════════════════
    // WAITING PHASE
    // ══════════════════════════════════════════════════════════════════
    if (phaseRef.current === 'waiting') {
      camera.position.copy(targetPos);

      controls.target.copy(target);
      controls.update();
      return;
    }

    // ══════════════════════════════════════════════════════════════════
    // ORBIT PHASE
    // ══════════════════════════════════════════════════════════════════
    if (phaseRef.current === 'orbiting') {
      const orbitSpeed = 0.8;
      const targetAngle = Math.PI * 2;
      orbitAngleRef.current += orbitSpeed * 0.016;

      if (orbitAngleRef.current >= targetAngle) {
        phaseRef.current = 'done';
        return;
      }

      const radius = camera.position.distanceTo(target);
      // eslint-disable-next-line react-hooks/immutability
      camera.position.x = target.x + radius * Math.sin(orbitAngleRef.current);

      camera.position.z = target.z + radius * Math.cos(orbitAngleRef.current);

      camera.position.y = target.y + 100;

      controls.target.copy(target);
      controls.update();
      return;
    }
  });

  // ── Cleanup ────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (waitTimerRef.current) clearTimeout(waitTimerRef.current);
      if (controlsRef.current && listenersAttachedRef.current) {
        controlsRef.current.removeEventListener('start', abort);
        listenersAttachedRef.current = false;
      }
    };
    // Mount-only cleanup: refs stay current without being in the dep array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
