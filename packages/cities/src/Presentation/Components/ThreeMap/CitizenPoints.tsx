/**
 * CitizenPoints — R3F component rendering citizens as colored points
 *
 * Uses a single THREE.Points with per-vertex colors. Positions and colors
 * update from the simulation store each frame (or on state change).
 * Colors map activity → color:
 *   sleeping   → deep night blue
 *   commuting  → amber
 *   working    → green
 *   leisure    → orange
 *   home       → gray
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../../Infrastructure/Stores/simulationStore';

export const ACTIVITY_COLORS: Record<string, THREE.Color> = {
  sleeping: new THREE.Color('#1a237e'),
  commuting: new THREE.Color('#ffb300'),
  working: new THREE.Color('#66bb6a'),
  leisure: new THREE.Color('#ff8a65'),
  home: new THREE.Color('#9e9e9e'),
};

export function CitizenPoints() {
  const states = useSimulationStore(s => s.citizenStates);
  const enabled = useSimulationStore(s => s.citizensEnabled);
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = states.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20000);
    return geo;
  }, [states.length]);

  // Keep geometry buffer size in sync if population changes
  useMemo(() => {
    const count = states.length;
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    if (pos.count !== count) {
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states.length]);

  useFrame(() => {
    if (!pointsRef.current) return;
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    const col = geometry.getAttribute('color') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const colArr = col.array as Float32Array;
    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      const v = s.position;
      // Defence-in-depth: a corrupted state (NaN/±Infinity — historically from
      // negative distance extrapolation on rewind) must never be written into
      // the GPU buffer; poisoned buffers hang the renderer. Skip the point.
      if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) continue;
      // The city lives in the XZ plane in the Three scene (Y up)
      arr[i * 3] = v.x;
      arr[i * 3 + 1] = 0.5; // small lift above ground
      arr[i * 3 + 2] = v.y;
      const c = ACTIVITY_COLORS[s.activity] ?? ACTIVITY_COLORS.home;
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  if (!enabled) return null;

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={2}
        vertexColors
        sizeAttenuation={false}
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}
