/**
 * AirflowSimulationService tests — particle advection over the duct graph.
 *
 * The engine writes DIRECTLY into Float32Arrays that the R3F renderer will
 * pass to THREE.BufferAttribute — arrays ARE the GPU buffers, no copies.
 * All tests operate on typed arrays; no Three dependency.
 */
import { describe, it, expect } from 'vitest';
import { buildDuctNetwork } from '../../Domain/Entities/DuctNetwork';
import { createAirflowSimulation, ROOM, type AirflowParams } from './AirflowSimulationService';

const network = buildDuctNetwork();

function baseParams(overrides: Partial<AirflowParams> = {}): AirflowParams {
  return {
    fanSpeed: 1,
    mode: 'cool',
    simSpeed: 1,
    // All grills open by default (supply AND return — same as the store default)
    grillOpen: Object.fromEntries(
      [...network.supplyGrillIds, ...network.returnGrillIds].map(id => [id, true]),
    ),
    ...overrides,
  };
}

function allFinite(arr: Float32Array): boolean {
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isFinite(arr[i])) return false;
  }
  return true;
}

describe('createAirflowSimulation', () => {
  it('allocates typed arrays of count*3 for positions/colors', () => {
    const sim = createAirflowSimulation(network, 100);
    expect(sim.positions.length).toBe(300);
    expect(sim.colors.length).toBe(300);
    expect(sim.count).toBe(100);
  });

  it('allocates per-particle state arrays', () => {
    const sim = createAirflowSimulation(network, 50);
    expect(sim.segmentIndices.length).toBe(50);
    expect(sim.progress.length).toBe(50);
    expect(sim.flags.length).toBe(50);
  });

  it('initial positions are finite and valid (no NaN/Infinity)', () => {
    const sim = createAirflowSimulation(network, 200);
    expect(allFinite(sim.positions)).toBe(true);
    expect(allFinite(sim.colors)).toBe(true);
  });

  it('distributes initial particles across all supply segments (no clump at unit)', () => {
    const sim = createAirflowSimulation(network, 50);
    const uniqueSegments = new Set(sim.segmentIndices);
    expect(uniqueSegments.size).toBeGreaterThan(1); // spread, not all in seg 0
    for (let i = 0; i < 50; i++) {
      expect(sim.segmentIndices[i]).toBeLessThan(network.segments.length);
    }
  });
});

describe('stepSimulation — motion', () => {
  it('fanSpeed = 0 leaves positions unchanged (no flow)', () => {
    const sim = createAirflowSimulation(network, 40);
    const before = new Float32Array(sim.positions);
    sim.step(baseParams({ fanSpeed: 0 }), 0.1);
    for (let i = 0; i < before.length; i++) {
      expect(sim.positions[i]).toBeCloseTo(before[i], 6);
    }
  });

  it('fanSpeed > 0 moves particles along the segment direction', () => {
    const sim = createAirflowSimulation(network, 1);
    const p0 = sim.positions[1]; // y of particle 0 (starts at unit y≈1)
    sim.step(baseParams(), 0.1);
    expect(sim.positions[1]).toBeGreaterThan(p0); // moving UP the supply riser
    expect(allFinite(sim.positions)).toBe(true);
  });

  it('higher fanSpeed advances further than lower fanSpeed', () => {
    const a = createAirflowSimulation(network, 1);
    const b = createAirflowSimulation(network, 1);
    a.step(baseParams({ fanSpeed: 0.5 }), 0.2);
    b.step(baseParams({ fanSpeed: 1 }), 0.2);
    // Progress gain (not Y — the unit riser now starts at y=13 on the roof
    // and its length changed; progress along the segment is the robust measure).
    expect(b.progress[0]).toBeGreaterThan(a.progress[0]);
  });

  it('higher AHU airflow rate advances further (flowScale)', () => {
    const low = createAirflowSimulation(network, 1);
    const high = createAirflowSimulation(network, 1);
    low.step(baseParams({ airFlowRate: 0.5 }), 0.2);
    high.step(baseParams({ airFlowRate: 2.0 }), 0.2);
    expect(high.progress[0]).toBeGreaterThan(low.progress[0]);
  });

  it('progress never exceeds 1 (clamped at segment end)', () => {
    const sim = createAirflowSimulation(network, 30);
    // Big dt should not push progress past 1
    sim.step(baseParams(), 5);
    for (let i = 0; i < sim.count; i++) {
      expect(sim.progress[i]).toBeLessThanOrEqual(1);
    }
  });

  it('never writes NaN/Infinity after many steps', () => {
    const sim = createAirflowSimulation(network, 120);
    for (let s = 0; s < 200; s++) {
      sim.step(baseParams(), 0.05);
    }
    expect(allFinite(sim.positions)).toBe(true);
  });

  it('is deterministic: same params + dt = identical output', () => {
    const a = createAirflowSimulation(network, 80);
    const b = createAirflowSimulation(network, 80);
    for (let s = 0; s < 50; s++) {
      const params = baseParams();
      a.step(params, 0.03);
      b.step(params, 0.03);
    }
    for (let i = 0; i < a.positions.length; i++) {
      expect(a.positions[i]).toBe(b.positions[i]);
    }
  });
});

describe('stepSimulation — grills and routing', () => {
  it('a particle reaching an OPEN supply grill gets the ROOM flag', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.99;
    sim.step(baseParams(), 5); // definitely arrive
    expect(sim.flags[0] & ROOM).toBe(ROOM);
  });

  it('a particle reaching a CLOSED supply grill keeps flowing (seeks another route)', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.99;
    const params = baseParams();
    // Close BOTH grills of floor 0 → flow has nowhere to go on this floor
    params.grillOpen['grill-s-0-0'] = false;
    params.grillOpen['grill-s-0-1'] = false;
    sim.step(params, 5);
    // With both closed, a particle that reached the branch cannot exit;
    // it must not be stuck in limbo — flag cleared and routed somewhere valid.
    expect(sim.flags[0] & ROOM).toBe(0);
    expect(sim.segmentIndices[0]).toBeGreaterThanOrEqual(0);
    expect(sim.segmentIndices[0]).toBeLessThan(network.segments.length);
  });

  it('closed grills on floor 0 redirect flow UP the riser to floor 1', () => {
    const sim = createAirflowSimulation(network, 1);
    // Put the particle exactly at the riser junction of floor 0
    const riserSeg = network.segments.findIndex(s => s.id === 'seg-unit-to-sj0');
    sim.segmentIndices[0] = riserSeg;
    sim.progress[0] = 0.999;
    const params = baseParams();
    params.grillOpen['grill-s-0-0'] = false;
    params.grillOpen['grill-s-0-1'] = false;
    sim.step(params, 5);
    // Should be heading to floor 1 (seg-sj0-to-sj1) because floor 0 is sealed
    const seg = network.segments[sim.segmentIndices[0]];
    expect(seg.id).toBe('seg-sj0-to-sj1');
  });

  it('open grills on floor 0 route into the floor-0 branch', () => {
    const sim = createAirflowSimulation(network, 1);
    const riserSeg = network.segments.findIndex(s => s.id === 'seg-unit-to-sj0');
    sim.segmentIndices[0] = riserSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5); // all grills open by default
    const seg = network.segments[sim.segmentIndices[0]];
    expect(seg.id).toBe('seg-sj0-to-ds0');
  });

  it('flow reaching the unit is recycled back into the supply riser (closed loop)', () => {
    const sim = createAirflowSimulation(network, 1);
    const returnSeg = network.segments.findIndex(s => s.id === 'seg-rj0-to-unit');
    sim.segmentIndices[0] = returnSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5);
    expect(sim.segmentIndices[0]).toBe(0); // back to seg-unit-to-sj0
    expect(allFinite(sim.positions)).toBe(true);
  });

  it('particles follow the return path to close the loop', () => {
    const sim = createAirflowSimulation(network, 1);
    const retGrillSeg = network.segments.findIndex(s => s.id === 'seg-gr0-0-to-dr0');
    sim.segmentIndices[0] = retGrillSeg;
    sim.progress[0] = 0.5;
    sim.step(baseParams(), 5);
    const seg = network.segments[sim.segmentIndices[0]];
    // From the return grill the flow goes toward the return riser
    expect(['seg-dr0-to-rj0', 'seg-rj0-to-unit', 'seg-rj1-to-rj0']).toContain(seg.id);
  });

  it('recycles the particle pool without growing arrays', () => {
    const sim = createAirflowSimulation(network, 64);
    const posLen = sim.positions.length;
    const segLen = sim.segmentIndices.length;
    for (let s = 0; s < 500; s++) {
      sim.step(baseParams(), 0.03);
    }
    expect(sim.positions.length).toBe(posLen);
    expect(sim.segmentIndices.length).toBe(segLen);
    expect(allFinite(sim.positions)).toBe(true);
  });
});

describe('stepSimulation — colors', () => {
  it('cool mode produces blue-ish supply colors (b > r)', () => {
    const sim = createAirflowSimulation(network, 1);
    sim.step(baseParams({ mode: 'cool' }), 0.05);
    const r = sim.colors[0];
    const b = sim.colors[2];
    expect(b).toBeGreaterThan(r);
  });

  it('high target temperature produces red-ish supply colors (r > b), low → blue (b > r)', () => {
    const sim = createAirflowSimulation(network, 1);
    sim.step(baseParams({ targetTemperature: 28 }), 0.05);
    const rHot = sim.colors[0];
    const bHot = sim.colors[2];
    expect(rHot).toBeGreaterThan(bHot);

    sim.step(baseParams({ targetTemperature: 16 }), 0.05);
    const rCold = sim.colors[0];
    const bCold = sim.colors[2];
    expect(bCold).toBeGreaterThan(rCold);
  });

  it('colors stay within [0,1]', () => {
    const sim = createAirflowSimulation(network, 50);
    for (let s = 0; s < 100; s++) {
      sim.step(baseParams({ mode: s % 2 === 0 ? 'cool' : 'heat' }), 0.05);
    }
    for (let i = 0; i < sim.colors.length; i++) {
      expect(sim.colors[i]).toBeGreaterThanOrEqual(0);
      expect(sim.colors[i]).toBeLessThanOrEqual(1);
    }
  });
});

describe('stepSimulation — room particles', () => {
  it('ROOM particles propagate through the floor volume toward the return grill', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5);
    expect(sim.flags[0] & ROOM).toBe(ROOM);

    // Stays within the building footprint while drifting through the room
    const first = sim.positions.slice(0, 3);
    for (let k = 0; k < 30; k++) {
      sim.step(baseParams(), 0.1);
      const x = sim.positions[0];
      const y = sim.positions[1];
      const z = sim.positions[2];
      expect(Math.abs(x)).toBeLessThanOrEqual(10.01);
      expect(Math.abs(z)).toBeLessThanOrEqual(7.51);
      expect(y).toBeGreaterThan(0);
      void first;
    }
  });

  it('ROOM completes → particle enters the return side (closed loop)', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.999;
    sim.step(baseParams(), 5);
    expect(sim.flags[0] & ROOM).toBe(ROOM);

    // Stop at the FIRST moment the room traversal finishes (the loop may
    // re-enter ROOM later, so measure the first return-path crossing).
    let finished = false;
    for (let k = 0; k < 400 && !finished; k++) {
      sim.step(baseParams(), 0.1);
      if (!(sim.flags[0] & ROOM)) finished = true;
    }
    expect(finished).toBe(true);
    const seg = network.segments[sim.segmentIndices[0]];
    const isReturn =
      seg.to.startsWith('grill-r-') ||
      seg.to.startsWith('dist-r-') ||
      seg.to.startsWith('ret-junc-');
    expect(isReturn).toBe(true);
  });

  it('ROOM color blends toward the floor temperature while propagating', () => {
    const sim = createAirflowSimulation(network, 1);
    const grillSeg = network.segments.findIndex(s => s.id === 'seg-ds0-to-gs0-0');
    sim.segmentIndices[0] = grillSeg;
    sim.progress[0] = 0.999;
    const coolFloor = baseParams({ mode: 'cool', targetTemperature: 16, floorTemps: [28, 28, 28] });
    sim.step(coolFloor, 5);
    // At ROOM start, color is closer to the supply blue
    const startB = sim.colors[2];
    // Advance deep into the room: the warm floor (28°) makes the puff drift
    // toward a warmer tint → blue channel falls relative to supply.
    for (let k = 0; k < 60; k++) sim.step(coolFloor, 0.1);
    const endB = sim.colors[2];
    expect(endB).toBeLessThan(startB);
  });
});
