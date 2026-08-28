/**
 * BuildingPlan — static 3-story building layout for the HVAC simulation.
 * Simple immutable data: floor count, floor height, footprint.
 * Topology of the duct network lives in the Domain.
 */

/** Vertical lift so floor 0's bottom never sits exactly on the ground. */
export const BUILDING_LIFT = 0.05;

export interface BuildingPlan {
  floorCount: number;
  floorHeight: number;
  width: number;
  depth: number;
}

export const BUILDING_PLAN: BuildingPlan = {
  floorCount: 3,
  floorHeight: 4,
  width: 20,
  depth: 15,
};

/** Single floor volume (m³) — shared by store + tooltip (no drift). */
export const FLOOR_VOLUME = BUILDING_PLAN.width * BUILDING_PLAN.floorHeight * BUILDING_PLAN.depth;