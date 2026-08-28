/**
 * Closed-grill tests — closing a supply return seals its duct run:
 * NO particles may travel toward a closed grill (Fran, 2026-08-26).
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

describe('closed grills seal their duct runs', () => {
  it('a particle already inside a supply branch toward a CLOSED grill is pulled out', () => {
    const params = baseParams();
    params.grillOpen['grill-s-0-0'] = false; // close this supply grill

    const sim = createAirflowSimulation(DUCT_NETWORK, 1);
    // Place particle mid-way on the branch feeding the CLOSED grill
    const closedSeg = DUCT_NETWORK.segments.find(s => s.to === 'grill-s-0-0')!;
    const segIdx = DUCT_NETWORK.segments.findIndex(s => s.id === closedSeg.id);
    sim.segmentIndices[0] = segIdx;
    sim.progress[0] = 0.5;

    // After the step, the branch must be empty: the particle redirects.
    sim.step(params, 0.05);
    const seg = DUCT_NETWORK.segments[sim.segmentIndices[0]];
    expect(seg.to).not.toBe('grill-s-0-0');
  });

  it('no particle travels toward a grill that was closed BEFORE spawning', () => {
    const params = baseParams();
    params.grillOpen['grill-s-1-1'] = false;

    const sim = createAirflowSimulation(DUCT_NETWORK, 200);
    for (let s = 0; s < 30; s++) sim.step(params, 0.1);

    for (let i = 0; i < sim.count; i++) {
      const seg = DUCT_NETWORK.segments[sim.segmentIndices[i]];
      expect(seg.to).not.toBe('grill-s-1-1');
    }
  });

  it('closing a grill during flight redirects particles already on the branch', () => {
    const sim = createAirflowSimulation(DUCT_NETWORK, 50);
    const params = baseParams();

    // Let particles spread, then close grill-s-2-1 mid-run.
    for (let s = 0; s < 60; s++) sim.step(params, 0.1);
    params.grillOpen['grill-s-2-1'] = false;
    for (let s = 0; s < 20; s++) sim.step(params, 0.1);

    for (let i = 0; i < sim.count; i++) {
      const seg = DUCT_NETWORK.segments[sim.segmentIndices[i]];
      if (seg.to === 'grill-s-2-1') {
        expect(sim.progress[i]).toBeLessThan(0.01); // parked/exited, not travelling
      }
    }
  });

  it('closed return grill blocks ROOM collection (redirect, not enter)', () => {
    const params = baseParams();
    params.grillOpen['grill-r-0-0'] = false; // close this return grill

    const sim = createAirflowSimulation(DUCT_NETWORK, 1);
    // Force a ROOM particle on floor 0 that would end at return grill 0-0
    sim.flags[0] = ROOM;
    sim.roomFloor[0] = 0;
    sim.roomSupplySlot[0] = 0;
    sim.roomProgress[0] = 0.99;

    sim.step(params, 0.2);
    // It must NOT be on the segment leaving the closed return grill
    const seg = DUCT_NETWORK.segments[sim.segmentIndices[0]];
    expect(seg.from).not.toBe('grill-r-0-0');
  });
});
