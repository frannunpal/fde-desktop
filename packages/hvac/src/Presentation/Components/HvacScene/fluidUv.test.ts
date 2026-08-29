/**
 * fluidUv tests — world→UV mapping and floor-from-Y.
 */
import { describe, it, expect } from 'vitest';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import { worldToUv, floorFromY } from './fluidUv';

describe('worldToUv', () => {
  it('maps the building footprint corners to 0..1', () => {
    const nw = worldToUv(-BUILDING_PLAN.width / 2, -BUILDING_PLAN.depth / 2);
    expect(nw[0]).toBeCloseTo(0);
    expect(nw[1]).toBeCloseTo(0);
    const se = worldToUv(BUILDING_PLAN.width / 2, BUILDING_PLAN.depth / 2);
    expect(se[0]).toBeCloseTo(1);
    expect(se[1]).toBeCloseTo(1);
  });

  it('center maps to 0.5/0.5', () => {
    const c = worldToUv(0, 0);
    expect(c[0]).toBeCloseTo(0.5);
    expect(c[1]).toBeCloseTo(0.5);
  });
});

describe('floorFromY', () => {
  it('each slab maps to its floor index', () => {
    expect(floorFromY(2.5)).toBe(0);
    expect(floorFromY(6.5)).toBe(1);
    expect(floorFromY(10.5)).toBe(2);
  });

  it('clamps outside the building', () => {
    expect(floorFromY(-5)).toBe(0);
    expect(floorFromY(100)).toBe(2);
  });
});
