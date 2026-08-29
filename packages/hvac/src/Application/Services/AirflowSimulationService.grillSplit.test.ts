/**
 * Grill-split tests (Fran, 2026-08-28):
 *
 * 1. BUG-4: each floor has 2 supply grills but only slot 0 receives particle
 *    flow — the dist-s-* junction uses out.find() which always picks the FIRST
 *    open grill. Expected: round-robin across BOTH open grills.
 * 2. BUG-5: return grills collect air even when CLOSED — the ROOM path is
 *    built with a blind parity target (grill-r-{floor}-{i%2}) that ignores
 *    grillOpen. Expected: the room path (and re-paths when toggled mid-flight)
 *    target an OPEN return grill; no open return → recycle at the unit.
 */
import { describe, it, expect } from 'vitest';
import { DUCT_NETWORK } from '../../Domain/Entities/DuctNetwork';
import { createAirflowSimulation, ROOM, type AirflowParams } from './AirflowSimulationService';

function baseParams(): AirflowParams {
  return {
    fanSpeed: 1,
    mode: 'cool',
    targetTemperature: 21,
    grillOpen: Object.fromEntries(
      [...DUCT_NETWORK.supplyGrillIds, ...DUCT_NETWORK.returnGrillIds].map(id => [id, true]),
    ),
    simSpeed: 1,
  };
}

describe('BUG-4: both supply grills of a floor receive flow', () => {
  it('RED: with both supply grills open, floor-0 ROOM particles split across BOTH slots', () => {
    const params = baseParams();
    const sim = createAirflowSimulation(DUCT_NETWORK, 400);
    for (let s = 0; s < 150; s++) sim.step(params, 0.1);

    let slot0 = 0;
    let slot1 = 0;
    for (let i = 0; i < sim.count; i++) {
      if (sim.flags[i] & ROOM && sim.roomFloor[i] === 0) {
        if (sim.roomSupplySlot[i] === 1) slot1++;
        else slot0++;
      }
    }
    expect(slot0).toBeGreaterThan(0);
    expect(slot1).toBeGreaterThan(0);
  });

  it('with supply grill A closed, floor-0 flow goes through grill B', () => {
    const params = baseParams();
    params.grillOpen['grill-s-0-0'] = false;
    const sim = createAirflowSimulation(DUCT_NETWORK, 200);
    for (let s = 0; s < 150; s++) sim.step(params, 0.1);

    let slot1Room = 0;
    for (let i = 0; i < sim.count; i++) {
      if (sim.flags[i] & ROOM && sim.roomFloor[i] === 0 && sim.roomSupplySlot[i] === 1) {
        slot1Room++;
      }
    }
    expect(slot1Room).toBeGreaterThan(0);
  });
});

describe('BUG-5: return grills only collect when OPEN', () => {
  it('RED: ROOM particle flies toward the OPEN return grill, not the closed parity target', () => {
    const params = baseParams();
    params.grillOpen['grill-r-0-1'] = false; // return B closed

    // Particle index 1 → blind parity target grill-r-0-1 (CLOSED)
    const sim = createAirflowSimulation(DUCT_NETWORK, 2);
    sim.flags[1] = ROOM;
    sim.roomFloor[1] = 0;
    sim.roomSupplySlot[1] = 1;
    sim.roomProgress[1] = 0.95;
    sim.step(params, 0.1);

    const x = sim.positions[3];
    const y = sim.positions[4];
    const z = sim.positions[5];
    const g0 = DUCT_NETWORK.getNode('grill-r-0-0')!.position;
    const g1 = DUCT_NETWORK.getNode('grill-r-0-1')!.position;
    const d0 = Math.hypot(x - g0.x, y - g0.y, z - g0.z);
    const d1 = Math.hypot(x - g1.x, y - g1.y, z - g1.z);
    expect(d0).toBeLessThan(d1); // heading to the OPEN return grill
  });

  it('RED: closing the targeted return grill mid-flight re-paths to the other open one', () => {
    const params = baseParams();
    const sim = createAirflowSimulation(DUCT_NETWORK, 2);
    sim.flags[1] = ROOM;
    sim.roomFloor[1] = 0;
    sim.roomSupplySlot[1] = 1;
    sim.roomProgress[1] = 0.4;
    sim.step(params, 0.05); // path built toward grill-r-0-1 (open at this point)

    // Close the target mid-flight
    params.grillOpen['grill-r-0-1'] = false;
    sim.roomProgress[1] = 0.9;
    sim.step(params, 0.05);

    const x = sim.positions[3];
    const y = sim.positions[4];
    const z = sim.positions[5];
    const g0 = DUCT_NETWORK.getNode('grill-r-0-0')!.position;
    const g1 = DUCT_NETWORK.getNode('grill-r-0-1')!.position;
    const d0 = Math.hypot(x - g0.x, y - g0.y, z - g0.z);
    const d1 = Math.hypot(x - g1.x, y - g1.y, z - g1.z);
    expect(d0).toBeLessThan(d1); // re-targeted to the still-open grill
  });

  it('RED: with both return grills closed BEFORE room entry, the particle recycles immediately', () => {
    const params = baseParams();
    params.grillOpen['grill-r-0-0'] = false;
    params.grillOpen['grill-r-0-1'] = false;

    const sim = createAirflowSimulation(DUCT_NETWORK, 1);
    sim.flags[0] = ROOM;
    sim.roomFloor[0] = 0;
    sim.roomSupplySlot[0] = 0;
    sim.roomProgress[0] = 0.1;
    sim.step(params, 0.1);

    expect(sim.flags[0] & ROOM).toBe(0); // recycled at the unit
  });

  it('with both return grills closed at completion, the particle recycles at the unit', () => {
    const params = baseParams();
    params.grillOpen['grill-r-0-0'] = false;
    params.grillOpen['grill-r-0-1'] = false;

    const sim = createAirflowSimulation(DUCT_NETWORK, 1);
    sim.flags[0] = ROOM;
    sim.roomFloor[0] = 0;
    sim.roomSupplySlot[0] = 0;
    sim.roomProgress[0] = 0.99;
    sim.step(params, 0.2);

    expect(sim.flags[0] & ROOM).toBe(0);
    const seg = DUCT_NETWORK.segments[sim.segmentIndices[0]];
    expect(seg.from).toBe('unit');
  });
});
