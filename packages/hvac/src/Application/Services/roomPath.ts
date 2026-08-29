/**
 * roomPath — pure geometry helper for the ROOM particle phase.
 *
 * A particle that exits a supply grill drifts through the floor's volume and
 * is collected by a return grill of the SAME floor. The path is three
 * straight segments (waypoints): supply grill → room center → return grill.
 *
 * PER-PARTICLE VARIATION: the middle waypoint is offset by a deterministic
 * per-index `variation` in [-1, 1] so particles SPREAD through the room
 * volume instead of forming a single ribbon (Fran feedback, 2026-08-26).
 *
 * Pure functions, no Three.js — unit-testable.
 */
import type { DuctNetwork } from '../../Domain/Entities/DuctNetwork';
import type { Vector3Like } from '../../Domain/Entities/Vector3Like';
import { BUILDING_PLAN } from '../../Domain/Entities/BuildingPlan';

export interface RoomPath {
  /** Supply grill world position. */
  a: Vector3Like;
  /** Room center waypoint (middle of the floor volume). */
  b: Vector3Like;
  /** Return grill world position. */
  c: Vector3Like;
  /** Total path length (m). */
  length: number;
}

export function buildRoomPath(
  network: DuctNetwork,
  supplyGrillId: string,
  returnGrillId: string,
  variation = 0,
): RoomPath {
  const start = network.getNode(supplyGrillId);
  const end = network.getNode(returnGrillId);
  if (!start || !end) {
    throw new Error(`roomPath: missing grill node (${supplyGrillId}, ${returnGrillId})`);
  }

  const a: Vector3Like = { ...start.position };
  const c: Vector3Like = { ...end.position };
  // Room center in 3D: the middle waypoint drifts DOWN from the ceiling-hung
  // grills toward the FLOOR of the slab, so particles traverse the whole
  // room volume (Fran 2026-08-28). X/Z variation spreads through the
  // footprint (±6/±4 m), Y variation picks a different drop for each index.
  const v = Math.max(-1, Math.min(1, variation));
  const floor = start.floor ?? 0;
  const ceilingY = a.y; // grills hang near the slab top
  const floorY = floor * BUILDING_PLAN.floorHeight; // slab bottom
  const maxDrop = Math.max(ceilingY - floorY - 0.4, 0.1); // keep off the slab
  // FULL room-height descent: 20%..100% of the floor-to-ceiling drop (Fran
  // 2026-08-28, 2nd pass) — the air must visibly traverse the whole height.
  const drop = maxDrop * (0.2 + 0.8 * Math.abs(v)); // 20%..100% descent
  const b: Vector3Like = {
    x: v * 6, // ±6 m inside the ±10 m half-width
    y: a.y - drop,
    z: v * 4, // ±4 m inside the ±7.5 m half-depth
  };

  const length =
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) + Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z);

  return { a, b, c, length };
}

/** Interpolate along the path; t in [0,1] clamps to the endpoints. */
export function roomPositionAt(path: RoomPath, t: number): Vector3Like {
  const tt = t < 0 ? 0 : t > 1 ? 1 : t;
  if (tt <= 0.5) {
    const k = tt / 0.5;
    return {
      x: lerp(path.a.x, path.b.x, k),
      y: lerp(path.a.y, path.b.y, k),
      z: lerp(path.a.z, path.b.z, k),
    };
  }
  const k = (tt - 0.5) / 0.5;
  return {
    x: lerp(path.b.x, path.c.x, k),
    y: lerp(path.b.y, path.c.y, k),
    z: lerp(path.b.z, path.c.z, k),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
