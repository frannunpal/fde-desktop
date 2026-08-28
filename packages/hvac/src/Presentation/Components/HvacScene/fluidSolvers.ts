/**
 * fluidSolvers — central registry of the per-floor FluidSimulation instances.
 *
 * FluidFieldByFloor creates one solver per floor and registers it here so the
 * surface mesh (visualization) and the particle vertex shader (advection) can
 * read the SAME velocity/density textures without prop-drilling through R3F.
 */
import type { FluidSimulation } from 'three-fluid-fx';

const solversByFloor = new Map<number, FluidSimulation>();

export function registerFluidSolver(floor: number, sim: FluidSimulation): void {
  solversByFloor.set(floor, sim);
}

export function unregisterFluidSolver(floor: number): void {
  solversByFloor.delete(floor);
}

export function getFluidSolver(floor: number): FluidSimulation | undefined {
  return solversByFloor.get(floor);
}

/** All active solvers (for disposal). */
export function getFluidSolvers(): FluidSimulation[] {
  return [...solversByFloor.values()];
}

export function clearFluidSolvers(): void {
  solversByFloor.clear();
}