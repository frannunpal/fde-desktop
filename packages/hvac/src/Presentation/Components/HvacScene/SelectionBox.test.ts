/**
 * SelectionBox tests (Fase D) — green highlight on hover AND click.
 */
import { describe, it, expect } from 'vitest';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import { elementBounds, SELECTION_BUILDING_LIFT } from './SelectionBox';

describe('elementBounds', () => {
  it('floor box matches the building floor dimensions', () => {
    const b = elementBounds({ type: 'floor', id: '0' }, false);
    expect(b).not.toBeNull();
    expect(b!.size[0]).toBe(BUILDING_PLAN.width);
    expect(b!.size[1]).toBe(BUILDING_PLAN.floorHeight);
    expect(b!.size[2]).toBe(BUILDING_PLAN.depth);
  });

  it('floor 0 sits at half floor height + lift (z-fighting fix)', () => {
    const b = elementBounds({ type: 'floor', id: '0' }, false);
    expect(b!.position[1]).toBeCloseTo(BUILDING_PLAN.floorHeight / 2 + SELECTION_BUILDING_LIFT);
  });

  it('exploded floor floats up by the gap', () => {
    const b = elementBounds({ type: 'floor', id: '2' }, true);
    // y = lift + (2.5)*4 + 2*2.5
    expect(b!.position[1]).toBeCloseTo(
      SELECTION_BUILDING_LIFT + 2.5 * BUILDING_PLAN.floorHeight + 5,
    );
  });

  it('duct box spans between its two nodes', () => {
    const b = elementBounds({ type: 'duct', id: 'seg-sj0-to-ds0' }, false);
    expect(b).not.toBeNull();
    expect(b!.size[0]).toBeGreaterThan(8); // sj0 (0) → ds0 (9) on x
  });

  it('unknown grill/duct returns null bounds', () => {
    expect(elementBounds({ type: 'grill', id: 'nope' }, false)).toBeNull();
    expect(elementBounds({ type: 'duct', id: 'nope' }, false)).toBeNull();
  });
});
