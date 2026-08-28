/**
 * BuildingPlan — static 3-story building layout for the HVAC simulation.
 * Simple immutable data: floor count, floor height, footprint.
 * Topology of the duct network lives in the Domain whenever Fase 1 lands.
 */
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