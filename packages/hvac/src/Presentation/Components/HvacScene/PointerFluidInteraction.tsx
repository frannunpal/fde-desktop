/**
 * PointerFluidInteraction — subtle pointer splats into the fluid field.
 *
 * Mirrors three-fluid-fx's attachPointerSplats, adapted for PER-FLOOR
 * solvers: the pointer NDC is provided by R3F's state; we unproject at the
 * building's mid-height plane to get a world position and push a GENTLE force
 * into ALL floor solvers at that footprint column (small radius + low force
 * keep the fluid's vortex "blobs" intact — Fran's constraint, 2026-08-26).
 *
 * NOTE: a per-floor raycast is meaningless under an isometric camera (a
 * single screen pixel maps through the whole depth), so the splat is
 * axis-aligned — every solver receives the same column.
 */
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getFluidSolvers } from './fluidSolvers';
import { worldToUv } from './fluidUv';

/** Gentle by default: small radius + low force. */
const OPTIONS = {
  splatRadius: 0.05,
  splatForce: 0.12,
  color: [0.6, 0.8, 1.0] as [number, number, number],
};

/** Unproject plane near the center of the 3 floors (column anchor). */
const MID_HEIGHT = 6.5;

export function PointerFluidInteraction() {
  const camera = useThree(s => s.camera);
  const pointer = useThree(s => s.pointer); // NDC updated by R3F on pointermove
  const gl = useThree(s => s.gl);

  useEffect(() => {
    // Hoist the scratch objects (no per-tick allocations, Reviewer 3).
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MID_HEIGHT);
    const hit = new THREE.Vector3();
    let last: THREE.Vector3 | null = null;

    const onFrame = () => {
      // Only act while the pointer is inside the canvas.
      if (pointer.x < -1 || pointer.x > 1 || pointer.y < -1 || pointer.y > 1) return;

      raycaster.setFromCamera(pointer, camera);
      const ok = raycaster.ray.intersectPlane(plane, hit);
      if (!ok) return;

      // Gentle force: use the delta from the last splat so moving the cursor
      // pushes flow, but a stationary pointer does not drill a hole.
      let dx = 0;
      let dz = 0;
      if (last) {
        dx = (hit.x - last.x) * OPTIONS.splatForce;
        dz = (hit.z - last.z) * OPTIONS.splatForce;
      }
      last = hit.clone();

      const [u, v] = worldToUv(hit.x, hit.z);
      const splatOptions = { radius: OPTIONS.splatRadius, color: OPTIONS.color };
      // All floors at this footprint column — isometric camera, one column.
      for (const sim of getFluidSolvers()) {
        sim.addSplat(u, v, dx, dz, splatOptions);
      }
    };

    gl.domElement.style.cursor = 'crosshair';
    const id = window.setInterval(onFrame, 100); // ~10 Hz, subtle
    return () => {
      window.clearInterval(id);
      gl.domElement.style.cursor = '';
    };
  }, [camera, pointer, gl]);

  // No visible output — the solver works offscreen.
  return null;
}