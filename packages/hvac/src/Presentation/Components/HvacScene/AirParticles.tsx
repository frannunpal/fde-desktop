/**
 * AirParticles — THREE.Points rendering the airflow simulation.
 *
 * Zero-copy bridge: the Float32Arrays created by createAirflowSimulation are
 * passed DIRECTLY to THREE.BufferAttribute — same memory as the GPU buffer.
 * useFrame advances the engine with the current store params and flags the
 * buffers dirty.
 */
import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import {
  createAirflowSimulation,
  type AirflowSimulation,
} from '../../../Application/Services/AirflowSimulationService';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { segmentOffsetY } from '../../Layout/explodedLayout';

/** Particle pool size. */
export const PARTICLE_COUNT = 1000;

export function AirParticles() {
  const simRef = useRef<AirflowSimulation | null>(null);
  const [sim] = useState(() => {
    const s = createAirflowSimulation(DUCT_NETWORK, PARTICLE_COUNT);
    simRef.current = s;
    return s;
  });
  const exploded = useHvacStore(s => s.explodedView);

  // Geometry whose position/color attributes ARE the engine arrays.
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sim.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(sim.colors, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 60);
    return geo;
  }, [sim]);

  // When exploded view is off, positions are the raw engine values.
  // When on, we lift each particle by its segment's floor offset.
  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05); // clamp dt to avoid huge jumps on tab switch
    const st = useHvacStore.getState();

    // Advance the THERMAL model (physical seconds scaled by simSpeed so the
    // demo feels responsive; the ETA shown is always the precomputed physical
    // value regardless of this scale).
    st.stepThermal?.(dt * st.simSpeed);

    sim.step(
      {
        fanSpeed: st.fanSpeed,
        mode: st.mode,
        targetTemperature: st.targetTemperature,
        grillOpen: { ...st.grillOpen, ...st.returnGrillOpen },
        simSpeed: st.simSpeed,
        floorTemps: st.floorTemps,
      },
      dt,
    );

    if (exploded) {
      const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < sim.count; i++) {
        const seg = DUCT_NETWORK.segments[sim.segmentIndices[i]];
        arr[i * 3 + 1] = sim.positions[i * 3 + 1] + segmentOffsetY(seg, DUCT_NETWORK, true);
      }
    } else {
      // Direct: the attribute array is the engine array; nothing to copy.
      (geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }
    (geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={5}
        vertexColors
        sizeAttenuation={false}
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}