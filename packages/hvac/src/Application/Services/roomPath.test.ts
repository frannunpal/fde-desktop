/**
 * roomPath — pure geometry for the ROOM phase: a particle exits a supply
 * grill, drifts toward the center of the floor's volume, then to a return
 * grill of the same floor. Straight-line segments (no weird curves — lesson
 * learned from the EXITING sine fix).
 */
import { describe, it, expect } from 'vitest';
import { buildDuctNetwork } from '../../Domain/Entities/DuctNetwork';
import { BUILDING_PLAN } from '../../Domain/Entities/BuildingPlan';
import { buildRoomPath, roomPositionAt } from './roomPath';

const network = buildDuctNetwork();

describe('buildRoomPath', () => {
  it('builds a 3-point path from supply grill → room center → return grill (variation 0 = center)', () => {
    const path = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', 0);
    // Start at the supply grill position
    expect(path.a.x).toBeCloseTo(9);
    expect(path.a.z).toBeCloseTo(-3);
    // Middle near the room center (x≈0, z≈0)
    expect(Math.abs(path.b.x)).toBeLessThan(0.001);
    expect(Math.abs(path.b.z)).toBeLessThan(0.001);
    // End at the return grill
    expect(path.c.x).toBeCloseTo(-9);
    expect(path.c.z).toBeCloseTo(-1);
    expect(path.length).toBeGreaterThan(0);
  });

  it('path stays within the building footprint (±10 x, ±7.5 z)', () => {
    for (const id of network.supplyGrillIds) {
      const returnId = `grill-r-${network.floorOfGrill(id)}-0`;
      const path = buildRoomPath(network, id, returnId);
      for (const p of [path.a, path.b, path.c]) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(10.01);
        expect(Math.abs(p.z)).toBeLessThanOrEqual(7.51);
      }
    }
  });

  it('3D: middle waypoint DROPS below the ceiling-hung grills (room volume)', () => {
    const path = buildRoomPath(network, 'grill-s-1-0', 'grill-r-1-0');
    // Start and end at grill height (near ceiling)
    expect(path.a.y).toBeCloseTo(path.c.y, 4);
    // Middle descends toward the floor → strictly lower than the grills
    expect(path.b.y).toBeLessThan(path.a.y);
    // And the descent keeps it inside this floor's slab (never below it)
    const floorY = 1 * 4;
    expect(path.b.y).toBeGreaterThan(floorY);
    expect(path.b.y).toBeLessThan(path.a.y);
  });

  it('3D: bigger variation → deeper drop (spread in Y too)', () => {
    const shallow = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', 0.1);
    const deep = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', 0.9);
    expect(deep.b.y).toBeLessThan(shallow.b.y);
  });

  it('3D: full variation drops almost to the floor (room HEIGHT is traversed)', () => {
    const floorY = 1 * BUILDING_PLAN.floorHeight;
    const path = buildRoomPath(network, 'grill-s-1-0', 'grill-r-1-0', 1);
    // Biggest drop → middle waypoint hugs the slab (0.4 m clearance)
    expect(path.b.y).toBeLessThan(floorY + 0.8);
    expect(path.b.y).toBeGreaterThan(floorY); // never below the slab
  });
});

describe('buildRoomPath — per-particle variation (spread, not ribbon)', () => {
  it('variation 0 → middle waypoint at the room center', () => {
    const path = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', 0);
    expect(Math.abs(path.b.x)).toBeLessThan(0.001);
    expect(Math.abs(path.b.z)).toBeLessThan(0.001);
  });

  it('different variations → different middle waypoints (spread)', () => {
    const p1 = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', -0.8);
    const p2 = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0', 0.8);
    expect(Math.abs(p1.b.x - p2.b.x)).toBeGreaterThan(5);
    expect(Math.abs(p1.b.z - p2.b.z)).toBeGreaterThan(2);
  });

  it('same variation → same path (deterministic)', () => {
    const p1 = buildRoomPath(network, 'grill-s-1-0', 'grill-r-1-0', 0.4);
    const p2 = buildRoomPath(network, 'grill-s-1-0', 'grill-r-1-0', 0.4);
    expect(p1).toEqual(p2);
  });

  it('middle waypoint stays inside the footprint for any variation', () => {
    for (let v = -1; v <= 1; v += 0.25) {
      const path = buildRoomPath(network, 'grill-s-2-1', 'grill-r-2-1', v);
      expect(Math.abs(path.b.x)).toBeLessThanOrEqual(10.01);
      expect(Math.abs(path.b.z)).toBeLessThanOrEqual(7.51);
    }
  });
});

describe('roomPositionAt', () => {
  it('t=0 is the supply grill, t=1 is the return grill', () => {
    const path = buildRoomPath(network, 'grill-s-2-1', 'grill-r-2-1');
    const p0 = roomPositionAt(path, 0);
    const p1 = roomPositionAt(path, 1);
    expect(p0.x).toBeCloseTo(9);
    expect(p0.z).toBeCloseTo(3);
    expect(p1.x).toBeCloseTo(-9);
    expect(p1.z).toBeCloseTo(5);
  });

  it('t=0.5 is near the room center (far from both grills)', () => {
    const path = buildRoomPath(network, 'grill-s-0-0', 'grill-r-0-0');
    const mid = roomPositionAt(path, 0.5);
    expect(Math.abs(mid.x)).toBeLessThanOrEqual(Math.abs(path.b.x) + 0.01);
    expect(Math.abs(mid.z)).toBeLessThanOrEqual(Math.abs(path.b.z) + 0.01);
    // Mid point is NOT at either grill
    expect(Math.hypot(mid.x - path.a.x, mid.z - path.a.z)).toBeGreaterThan(4);
    expect(Math.hypot(mid.x - path.c.x, mid.z - path.c.z)).toBeGreaterThan(4);
  });

  it('t outside [0,1] clamps to the endpoints', () => {
    const path = buildRoomPath(network, 'grill-s-0-1', 'grill-r-0-1');
    expect(roomPositionAt(path, -1).x).toBeCloseTo(path.a.x);
    expect(roomPositionAt(path, 2).x).toBeCloseTo(path.c.x);
  });

  it('deterministic: same input → same output', () => {
    const path = buildRoomPath(network, 'grill-s-1-1', 'grill-r-1-1');
    const p = roomPositionAt(path, 0.33);
    const q = roomPositionAt(path, 0.33);
    expect(p).toEqual(q);
  });
});
