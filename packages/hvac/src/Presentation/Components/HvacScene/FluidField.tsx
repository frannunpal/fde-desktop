/**
 * FluidFieldByFloor — one FluidSimulation (Stable Fluids, GPU) per floor,
 * hidden under that floor's slab. Supply grills inject colored splats
 * (temperatureColor); return grills are neutral sinks. The simulation is
 * stepped each frame; downstream consumers can sample the velocity field to
 * advect ROOM particles and attach pointer splats.
 */
import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { FluidSimulation, type FluidSimulationOptions } from 'three-fluid-fx';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import { temperatureColor } from '../../../Application/Services/temperatureColor';
import { DEFAULT_AIRFLOW_RATE } from '../../../Domain/Services/ThermalModel';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { registerFluidSolver, clearFluidSolvers } from './fluidSolvers';
import { worldToUv } from './fluidUv';

const FLUID_OPTIONS: FluidSimulationOptions = {
  profile: 'performance', // 128² sim / 256² dye — 3 solvers = cheap
  enableVorticity: true, // "bultos" vivos (Fedkiw 2001)
  curlStrength: 0.7,
  reflectWalls: true, // bounded building: flow bounces off slab edges
  bfecc: true,
};

const SPLAT_RADIUS = 0.06; // UV² units — small, subtle
const SPLAT_FORCE = 0.8; // inflow strength from an open grill

export function FluidFieldByFloor() {
  const renderer = useThree(s => s.gl);
  const simsRef = useRef<FluidSimulation[]>([]);

  // Create one solver per floor, hidden (not rendered to the main scene).
  useLayoutEffect(() => {
    const sims: FluidSimulation[] = [];
    const floors = BUILDING_PLAN.floorCount;

    for (let f = 0; f < floors; f++) {
      let sim: FluidSimulation;
      try {
        sim = new FluidSimulation(renderer, FLUID_OPTIONS);
      } catch (e) {
        console.error('[hvac] FluidSimulation init failed:', e);
        return;
      }
      // The solver is built around a fullscreen quad; size to the floor
      // footprint aspect so splat UVs map to the actual floor slab.
      sim.resize(Math.round(BUILDING_PLAN.width * 10), Math.round(BUILDING_PLAN.depth * 10));
      registerFluidSolver(f, sim);
      sims.push(sim);
    }
    simsRef.current = sims;
    return () => {
      sims.forEach(sim => sim.dispose());
      clearFluidSolvers();
      simsRef.current = [];
    };
  }, [renderer]);

  useFrame((_state, delta) => {
    const sims = simsRef.current;
    if (sims.length === 0) return;

    const st = useHvacStore.getState();
    const temp = st.targetTemperature;
    const supplyColor = [...temperatureColor(temp)] as [number, number, number];
    // More AHU airflow → stronger inflow splats (Fran, 2026-08-26).
    const splatForce = SPLAT_FORCE * (st.airFlowRate / DEFAULT_AIRFLOW_RATE);
    // Reuse one options object (all splats share the same radius/color).
    const splatOptions = { radius: SPLAT_RADIUS, color: supplyColor };

    sims.forEach((sim, floor) => {
      // Open supply grills inject colored air (precomputed floor map).
      const grills = DUCT_NETWORK.supplyGrillsByFloor[floor] ?? [];
      for (const grillId of grills) {
        if (st.grillOpen[grillId] === false) continue;
        const node = DUCT_NETWORK.nodes[grillId];
        const [u, v] = worldToUv(node.position.x, node.position.z);
        // Direction toward the room center (negative x branch side → push +x)
        const dirX = node.position.x > 0 ? -1 : 1;
        sim.addSplat(u, v, dirX * splatForce, 0, splatOptions);
      }
      sim.step(Math.min(delta, 0.05));
    });
  });

  // Not rendered — solvers run offscreen (their own RTs).
  return null;
}