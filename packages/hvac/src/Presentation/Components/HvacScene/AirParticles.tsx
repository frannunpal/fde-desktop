/**
 * AirParticles — THREE.Points rendering the airflow simulation.
 *
 * Zero-copy bridge: the Float32Arrays created by createAirflowSimulation are
 * passed DIRECTLY to THREE.BufferAttribute — same memory as the GPU buffer.
 * useFrame advances the engine with the current store params and flags the
 * buffers dirty.
 *
 * FLUID ADVECTION (Sesion 2): the Points use a custom ShaderMaterial whose
 * vertex shader reads the per-floor velocity textures from three-fluid-fx
 * (sampler array indexed by `aFloor`, precomputed per particle) and shifts
 * ROOM particles by the Stable-Fluids field — GPU pure, no readback.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import {
  createAirflowSimulation,
  ROOM,
} from '../../../Application/Services/AirflowSimulationService';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { getFluidSolver } from './fluidSolvers';

/** Particle pool size. */
export const PARTICLE_COUNT = 100000;

/** World→fluid-UV mapping — derived from the building plan (no magic numbers). */
const FLUID_ADVECTION_STRENGTH = 0.02;
/** World-space blob size (m) — inverse-blip: grows when zooming in. */
const POINT_WORLD_SIZE = 0.45;

const VERTEX = /* glsl */ `
  // NOTE: three.js ShaderMaterial already injects position/normal/uv +
  // modelViewMatrix/projectionMatrix — do NOT redeclare them (redefinition).
  attribute vec3 color;      // three injects position but NOT color
  attribute float aFloor;   // -1 = duct/other, 0..2 = floor for fluid advection
  uniform sampler2D uVelocity0;
  uniform sampler2D uVelocity1;
  uniform sampler2D uVelocity2;
  uniform float uFluidStrength;
  uniform vec2 uHalfFootprint; // (10, 7.5)
  uniform float uPointSize;    // world-space blob size (m)
  uniform float uScreenScale;  // canvasHeightPx * pixelRatio / 2 (perspective scale)
  varying vec3 vColor;

  void main() {
    vColor = color;
    vec3 p = position;

    if (aFloor >= 0.0) {
      // map world XZ → fluid UV (0..1 over the floor footprint)
      vec2 uv = (p.xz + uHalfFootprint) / (uHalfFootprint * 2.0);
      vec2 vel;
      if (aFloor < 0.5) {
        vel = texture2D(uVelocity0, uv).xy;
      } else if (aFloor < 1.5) {
        vel = texture2D(uVelocity1, uv).xy;
      } else {
        vel = texture2D(uVelocity2, uv).xy;
      }
      p.xz += vel * uFluidStrength;
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // INVERSE BLIPS: points act like real world blobs — they GROW as the
    // camera zooms in (size / -mv.z), and a floor clamp keeps them visible
    // in the wide shot. min 6px (wide view) → max 90px (extreme zoom).
    float dist = max(-mv.z, 0.001);
    float size = uPointSize * uScreenScale / dist;
    gl_PointSize = clamp(size, 6.0, 90.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;

  // Cheap 2-octave value noise → organic puff edge (ink/smoke, not circle)
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);

    // Warp the radial falloff with a bit of noise → wispy, liquid-like edge
    // (INTENSIFICADO: 0.22 → 0.45 — much more organic ink edge)
    float warp = noise(c * 6.0 + 11.0) * 0.45;
    float d = r + warp;
    float alpha = smoothstep(0.5, 0.02, d + 0.15);

    // Bright core → soft transparent rim (intensificado: 0.6 → 1.3)
    vec3 col = vColor * (1.0 + (1.0 - clamp(r * 1.6, 0.0, 1.0)) * 1.3);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function AirParticles() {
  const floorAttrRef = useRef<THREE.BufferAttribute | null>(null);
  const size = useThree(s => s.size);
  const dpr = useThree(s => s.viewport.dpr);
  const uniformsRef = useRef<Record<string, THREE.IUniform<unknown>>>({
    uVelocity0: { value: null },
    uVelocity1: { value: null },
    uVelocity2: { value: null },
    uFluidStrength: { value: FLUID_ADVECTION_STRENGTH },
    uHalfFootprint: {
      value: new THREE.Vector2(BUILDING_PLAN.width / 2, BUILDING_PLAN.depth / 2),
    },
    uPointSize: { value: POINT_WORLD_SIZE },
    uScreenScale: { value: 400 },
  });

  const [sim] = useState(() => createAirflowSimulation(DUCT_NETWORK, PARTICLE_COUNT));

  // Geometry: engine arrays as attributes + per-particle floor flags.
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sim.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(sim.colors, 3));
    // aFloor: -1 by default (not fluid-advected); updated per-frame below.
    const floorArr = new Float32Array(sim.count).fill(-1);
    const floorAttr = new THREE.BufferAttribute(floorArr, 1);
    floorAttrRef.current = floorAttr;
    geo.setAttribute('aFloor', floorAttr);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), 60);
    return geo;
  }, [sim]);

  // Keep the three fluid textures wired once the solvers register.
  // useEffect + self-cancel: the old useMemo version's cleanup never ran
  // (React ignores the function returned from useMemo) → leaked timer.
  useEffect(() => {
    let id: number | undefined;
    const tryWire = () => {
      const v = uniformsRef.current;
      let allWired = true;
      for (let f = 0; f < BUILDING_PLAN.floorCount; f++) {
        const simF = getFluidSolver(f);
        if (simF) v[`uVelocity${f}`].value = simF.velocityProjectedTexture;
        else allWired = false;
      }
      if (allWired && id !== undefined) window.clearInterval(id);
    };
    id = window.setInterval(tryWire, 400);
    tryWire();
    return () => {
      if (id !== undefined) window.clearInterval(id);
    };
  }, []);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05); // clamp dt to avoid huge jumps on tab switch
    const st = useHvacStore.getState();

    // Perspective point scale: sizes in world units map to screen px.
    uniformsRef.current.uScreenScale.value = (size.height * dpr) / 2;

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
        airFlowRate: st.airFlowRate,
      },
      dt,
    );

    // Per-particle floor flag for fluid advection: ROOM particles carry their
    // floor; everything else is -1 (kept inside ducts, not advected).
    const floorArr = floorAttrRef.current?.array as Float32Array | null;
    if (floorArr) {
      for (let i = 0; i < sim.count; i++) {
        floorArr[i] = sim.flags[i] & ROOM ? sim.roomFloor[i] : -1;
      }
      floorAttrRef.current!.needsUpdate = true;
    }

    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    // Direct: the attribute array IS the engine array — zero-copy, nothing to
    // translate (no exploded view).
    pos.needsUpdate = true;
    (geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniformsRef.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}