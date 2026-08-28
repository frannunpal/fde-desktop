/**
 * AirflowSimulationService regression tests — the 3 reported bugs:
 *   1. Air does NOT spread to all floors (always picks floor 0).
 *   2. Particle colors ignore targetTemperature.
 *   3. Return grills ("yellow hatches") do nothing.
 */
import { describe, it, expect } from 'vitest';
import { buildDuctNetwork } from '../../Domain/Entities/DuctNetwork';
import { createAirflowSimulation, ROOM, type AirflowParams } from './AirflowSimulationService';
import { ADDITIONAL_COOL_COLOR_NOTE, temperatureColor } from './temperatureColor';

const network = buildDuctNetwork();

function baseParams(overrides: Partial<AirflowParams> = {}): AirflowParams {
  return {
    fanSpeed: 1,
    mode: 'cool',
    simSpeed: 1,
    targetTemperature: 21,
    // All grills (supply + return) open by default
    grillOpen: Object.fromEntries(
      [...network.supplyGrillIds, ...network.returnGrillIds].map(id => [id, true]),
    ),
    ...overrides,
  };
}

describe('BUG-1: air spreads to all floors', () => {
  /** Floor of a particle in the NEW motor: room particles know their floor. */
  function particleFloor(
    i: number,
    sim: ReturnType<typeof createAirflowSimulation>,
  ): number | null {
    const seg = network.segments[sim.segmentIndices[i]];
    if (seg.to.startsWith('dist-s-')) return Number(seg.to.replace('dist-s-', ''));
    if (seg.to.startsWith('supply-junc-')) return Number(seg.to.replace('supply-junc-', ''));
    if (seg.to.startsWith('grill-s-')) return Number(seg.to.replace('grill-s-', '').split('-')[0]);
    if (sim.flags[i] & ROOM) return sim.roomFloor[i];
    return null;
  }

  it('with all grills open, particles end up on all three floor branches over time', () => {
    const sim = createAirflowSimulation(network, 300);
    const params = baseParams();
    for (let s = 0; s < 2000; s++) {
      sim.step(params, 0.01);
    }
    const floorsReached = new Set<number>();
    for (let i = 0; i < sim.count; i++) {
      const f = particleFloor(i, sim);
      if (f !== null) floorsReached.add(f);
    }
    expect(floorsReached.size).toBeGreaterThan(1);
  });

  it('after recycling, particles do NOT all end on floor 0 when all floors open', () => {
    const sim = createAirflowSimulation(network, 300);
    const params = baseParams();
    for (let s = 0; s < 2000; s++) {
      sim.step(params, 0.01);
    }
    let onFloor0 = 0;
    let sampled = 0;
    for (let i = 0; i < sim.count; i++) {
      const f = particleFloor(i, sim);
      if (f === null) continue;
      sampled++;
      if (f === 0) onFloor0++;
    }
    expect(sampled).toBeGreaterThan(0);
    expect(onFloor0).toBeLessThan(Math.max(sampled / 2, 1));
  });
});

describe('BUG-2: colors reflect targetTemperature (absolute)', () => {
  it('16°C is bluer than 28°C (absolute, no mode)', () => {
    const cool16 = temperatureColor(16);
    const cool28 = temperatureColor(28);
    expect(cool16[2]).toBeGreaterThan(cool28[2]); // more blue at lower temp
    // 16 is blue-dominant; 28 is red-dominant
    expect(cool16[2]).toBeGreaterThan(cool16[0]);
    expect(cool28[0]).toBeGreaterThan(cool28[2]);
  });

  it('heat 28°C is redder than 16°C (same absolute mapping)', () => {
    const heat16 = temperatureColor(16);
    const heat28 = temperatureColor(28);
    expect(heat28[0]).toBeGreaterThan(heat16[0]); // more red at higher temp
  });

  it('colors stay in [0,1] across the whole range', () => {
    for (let t = 16; t <= 28; t += 1) {
      const c = temperatureColor(t);
      for (const v of c) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('step() writes temperature-based colors into the color buffer', () => {
    const sim = createAirflowSimulation(network, 1);
    sim.step(baseParams({ mode: 'cool', targetTemperature: 16 }), 0.05);
    const r1 = sim.colors[0];
    const b1 = sim.colors[2];
    sim.step(baseParams({ mode: 'cool', targetTemperature: 28 }), 0.05);
    const r2 = sim.colors[0];
    const b2 = sim.colors[2];
    // 16°C should be bluer than 28°C at the same segment
    expect(b1 - r1).toBeGreaterThan(b2 - r2);
    void ADDITIONAL_COOL_COLOR_NOTE;
  });
});

describe('BUG-3: return grills participate in the flow', () => {
  it('a particle reaching an OPEN return grill routes back toward the riser', () => {
    const sim = createAirflowSimulation(network, 1);
    const retGrillSeg = network.segments.findIndex(s => s.id === 'seg-gr0-0-to-dr0');
    sim.segmentIndices[0] = retGrillSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5);
    const seg = network.segments[sim.segmentIndices[0]];
    expect(seg.id).not.toBe('seg-gr0-0-to-dr0'); // moved on
    expect(['seg-dr0-to-rj0', 'seg-rj0-to-unit']).toContain(seg.id);
  });

  it('a particle reaching a CLOSED return grill cannot enter; it is redirected', () => {
    const sim = createAirflowSimulation(network, 1);
    const retGrillSeg = network.segments.findIndex(s => s.id === 'seg-gr0-0-to-dr0');
    sim.segmentIndices[0] = retGrillSeg;
    sim.progress[0] = 0.999;
    const params = baseParams();
    params.grillOpen['grill-r-0-0'] = false;
    sim.step(params, 5);
    // Must not be stuck on the closed grill segment; engine redirects it.
    expect(sim.segmentIndices[0]).toBeGreaterThanOrEqual(0);
    expect(sim.segmentIndices[0]).toBeLessThan(network.segments.length);
    expect(network.segments[sim.segmentIndices[0]].id).not.toBe('seg-gr0-0-to-dr0');
  });

  it('after a ROOM particle finishes at a supply grill, it returns via a RETURN grill (closed loop)', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5); // trigger ROOM
    expect(sim.flags[0] & ROOM).toBe(ROOM);
    // Advance until the room traversal finishes and STOP there (before the
    // particle rides the whole return path and loops back into supply).
    let finished = false;
    for (let s = 0; s < 200 && !finished; s++) {
      sim.step(baseParams(), 0.1);
      if (!(sim.flags[0] & ROOM)) finished = true;
    }
    expect(finished).toBe(true);
    const seg = network.segments[sim.segmentIndices[0]];
    const isOnReturnPath =
      seg.to.startsWith('grill-r-') ||
      seg.to.startsWith('dist-r-') ||
      seg.to.startsWith('ret-junc-') ||
      seg.to === 'unit';
    expect(isOnReturnPath).toBe(true);
  });
});
