/**
 * FluidSurfaceMesh — one liquid surface per floor.
 *
 * Visualizes the Stable-Fluids density field as a gentle plane lying at
 * the top of each floor's slab. The shader samples densityTexture for color
 * (already temperatureColor-tinted by the splats) and shifts the normal with
 * the density gradient so the surface convincingly "moves like liquid".
 *
 * The mesh is deliberately subtle (low opacity, no depth write) so ducts and
 * particles remain readable.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { BUILDING_PLAN, BUILDING_LIFT } from '../../../Domain/Entities/BuildingPlan';
import { getFluidSolver } from './fluidSolvers';

const SURFACE_HEIGHT = 0.06; // just above the slab → no z-fight with floors

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uDensity;
  uniform float uDensityScale;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec4 d = texture2D(uDensity, vUv);
    float density = d.b; // .b carries the density amount in this library
    vec4 col = d;        // .rgb = tinted dye-ish color

    // Fake surface lighting from the density gradient (sample neighbors)
    float e = 0.002;
    float dl = texture2D(uDensity, vUv + vec2(-e, 0.0)).b;
    float dr = texture2D(uDensity, vUv + vec2( e, 0.0)).b;
    float dt_ = texture2D(uDensity, vUv + vec2(0.0,-e)).b;
    float db = texture2D(uDensity, vUv + vec2(0.0, e)).b;
    vec3 n = normalize(vec3(dr - dl, 1.0, db - dt_));
    float light = 0.6 + 0.4 * max(dot(n, normalize(vec3(0.4, 1.0, 0.3))), 0.0);

    float strength = clamp(density * uDensityScale, 0.0, 1.0);
    vec3 rgb = mix(vec3(0.12, 0.16, 0.25), col.rgb * light, strength);
    gl_FragColor = vec4(rgb, uOpacity * (0.15 + 0.85 * strength));
  }
`;

interface FluidSurfaceProps {
  floor: number;
}

export function FluidSurfaceMesh({ floor }: FluidSurfaceProps) {
  const uniformsRef = useRef({
    uDensity: { value: null as THREE.Texture | null },
    uDensityScale: { value: 14 },
    uOpacity: { value: 0.45 },
  });

  // Wire the density texture from the registered solver once available.
  // Self-cancels after a successful wire (no perpetual poll timer).
  useLayoutEffect(() => {
    const wire = () => {
      const solver = getFluidSolver(floor);
      if (solver) {
        uniformsRef.current.uDensity.value = solver.densityTexture;
        return true;
      }
      return false;
    };
    if (wire()) return;
    const timer = window.setInterval(() => {
      if (wire()) window.clearInterval(timer);
    }, 300);
    return () => window.clearInterval(timer);
  }, [floor]);

  const geometry = useMemo(
    () => new THREE.PlaneGeometry(BUILDING_PLAN.width, BUILDING_PLAN.depth, 48, 36),
    [],
  );

  // Slab surface height: global lift (z-fight) + per-floor stacking offset so
  // adjacent surface planes don't coplanar-fight with their slab edges.
  const y = BUILDING_LIFT + BUILDING_PLAN.floorHeight * floor + floor * 0.05 + SURFACE_HEIGHT;
  // plane default faces +Z; rotate flat to lie on XZ
  const rotation = useMemo(() => new THREE.Euler(-Math.PI / 2, 0, 0), []);
  const position = useMemo<[number, number, number]>(
    () => [0, y, 0],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [floor],
  );

  return (
    <mesh geometry={geometry} position={position} rotation={rotation} renderOrder={5}>
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniformsRef.current}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}