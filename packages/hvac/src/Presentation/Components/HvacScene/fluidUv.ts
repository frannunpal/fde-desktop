/**
 * fluidUv — pure world→UV mapping helpers for the fluid solvers.
 * The building footprint (X: ±10, Z: ±7.5) maps to solver UV space 0..1.
 */
import { BUILDING_PLAN, BUILDING_LIFT } from '../../../Domain/Entities/BuildingPlan';

export function worldToUv(x: number, z: number): [number, number] {
  const u = (x + BUILDING_PLAN.width / 2) / BUILDING_PLAN.width;
  const v = (z + BUILDING_PLAN.depth / 2) / BUILDING_PLAN.depth;
  return [u, v];
}

/** Floor index from a world Y (slabs at floor*height + small lift). */
export function floorFromY(y: number): number {
  const i = Math.floor((y - BUILDING_LIFT) / BUILDING_PLAN.floorHeight);
  return Math.max(0, Math.min(BUILDING_PLAN.floorCount - 1, i));
}