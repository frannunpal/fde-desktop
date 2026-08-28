/**
 * AirflowSimulationService — particle advection over the duct network.
 *
 * The engine writes DIRECTLY into Float32Arrays (positions, colors) plus a
 * per-particle state (segmentIndices, progress, flags). The R3F renderer
 * passes the SAME arrays to THREE.BufferAttribute — arrays ARE the GPU
 * buffers, zero copies. The engine never imports Three.
 *
 * Particle states:
 *   - duct: moving along a network segment
 *   - ROOM: exited a supply grill, propagating through the floor volume
 *           toward a return grill (visible room propagation, ROOM phase)
 *   - (legacy EXITING flag remains exported for compatibility only)
 */
import type { DuctNetwork } from '../../Domain/Entities/DuctNetwork';
import type { DuctNode } from '../../Domain/Entities/DuctNode';
import { temperatureColor, temperatureReturnColor } from './temperatureColor';
import { buildRoomPath, roomPositionAt } from './roomPath';

export const EXITING = 1; // legacy — no longer produced by the engine
export const ROOM = 2;

export interface AirflowParams {
  /** 0..1 fan speed multiplier. */
  fanSpeed: number;
  /** cool = blue air, heat = red air. */
  mode: 'cool' | 'heat';
  /** Target temperature in °C (16..28) — drives particle color. */
  targetTemperature?: number;
  /** Supply + return grill open states keyed by grill id. */
  grillOpen: Record<string, boolean>;
  /** Simulation speed multiplier (visual). */
  simSpeed: number;
  /** Current floor temperatures in °C (index = floor) for room mixing. */
  floorTemps?: number[];
}

export interface AirflowSimulation {
  count: number;
  /** count*3 — position buffer; the SAME array the renderer assigns to Three. */
  positions: Float32Array;
  /** count*3 — rgb color buffer (Three vertexColors style). */
  colors: Float32Array;
  /** count — segment index per particle. */
  segmentIndices: Uint32Array;
  /** count — 0..1 progress per particle. */
  progress: Float32Array;
  /** count — bitmask per particle. */
  flags: Uint32Array;
  /** count — 0..1 exit decay while leaving a grill (legacy). */
  exitProgress: Float32Array;
  /** count — floor index of a ROOM particle. */
  roomFloor: Uint8Array;
  /** count — 0..1 progress along the room path. */
  roomProgress: Float32Array;
  /** count — supply grill slot (0/1) of a ROOM particle. */
  roomSupplySlot: Uint8Array;
  /** Advance the simulation one tick. */
  step: (params: AirflowParams, dt: number) => void;
}

/** Particles per second along a segment at fanSpeed = 1. */
export const BASE_SPEED = 8;
/** Room propagation speed (m/s) — slower than ducts so the puff is visible. */
export const ROOM_SPEED = 2.5;
/** Default target temperature when not supplied (safety). */
const DEFAULT_TEMPERATURE = 21;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Deterministic pseudo-random 0..0.9 offset by particle index.
 * Breaks lockstep; same index → same value (reproducible sims).
 */
function jitter(i: number): number {
  const h = (i * 2654435761) | 0; // Knuth multiplicative hash
  return ((h >>> 8) % 1000) / 1000 * 0.9;
}

/** Return grill id for a room particle: same floor, slot pick by index. */
function roomReturnGrillId(floor: number, i: number): string {
  return `grill-r-${floor}-${i % 2}`;
}

export function createAirflowSimulation(network: DuctNetwork, count = 600): AirflowSimulation {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const segmentIndices = new Uint32Array(count);
  const progress = new Float32Array(count);
  const flags = new Uint32Array(count);
  const exitProgress = new Float32Array(count);
  const roomFloor = new Uint8Array(count);
  const roomProgress = new Float32Array(count);
  const roomSupplySlot = new Uint8Array(count);

  // Segment lookups by id → index
  const segIndexById = new Map<string, number>();
  network.segments.forEach((seg, idx) => segIndexById.set(seg.id, idx));

  /** Respawn particle i at the AHU, first supply segment, with jitter. */
  function respawnAtUnit(i: number): void {
    segmentIndices[i] = 0; // seg-unit-to-sj0 is index 0 in buildSegmentSpecs
    progress[i] = jitter(i);
    flags[i] = 0;
    exitProgress[i] = 0;
    roomProgress[i] = 0;
  }

  /** Place particle i on the return segment leaving the given return grill. */
  function enterReturnGrill(i: number, grillId: string): void {
    const floor = network.floorOfGrill(grillId);
    const segId = `seg-gr${floor}-${grillId.endsWith('-1') ? '1' : '0'}-to-dr${floor}`;
    const idx = segIndexById.get(segId);
    if (idx !== undefined) {
      segmentIndices[i] = idx;
      progress[i] = jitter(i + 3); // different offset than unit respawn
      flags[i] = 0;
      exitProgress[i] = 0;
      roomProgress[i] = 0;
    } else {
      respawnAtUnit(i);
    }
  }

  /**
   * Enter the ROOM phase: particle leaves the supply grill and propagates
   * through the floor volume toward a return grill of the same floor.
   */
  function enterRoom(i: number, supplyGrillId: string): void {
    const floor = network.floorOfGrill(supplyGrillId);
    roomFloor[i] = floor;
    roomSupplySlot[i] = supplyGrillId.endsWith('-1') ? 1 : 0;
    roomProgress[i] = 0;
    flags[i] = ROOM;
    exitProgress[i] = 0;
  }

  /** Terminal grill routing (supply): open → ROOM; closed → seek another route. */
  function handleSupplyGrill(node: DuctNode, i: number, params: AirflowParams): boolean {
    if (!params.grillOpen[node.id]) return false;
    enterRoom(i, node.id);
    return true;
  }

  /**
   * After a room particle is redirected (return grill closed), fall back to
   * another open return grill of the same floor, or the unit.
   */
  function routeBackToReturn(i: number, supplyFloor: number, params: AirflowParams): void {
    const openReturns = network.returnGrillIds.filter(
      id => network.floorOfGrill(id) === supplyFloor && params.grillOpen[id],
    );
    if (openReturns.length === 0) {
      respawnAtUnit(i);
      return;
    }
    const grillId = openReturns[i % openReturns.length];
    enterReturnGrill(i, grillId);
  }

  // Initial spawn: distribute the pool across ALL supply segments (not just
  // the unit) so the whole network is populated from frame 1. Each particle
  // gets a deterministic per-index progress jitter to break lockstep.
  {
    const supplySegs = network.segments
      .map((seg, idx) => ({ seg, idx }))
      .filter(({ seg }) => network.nodes[seg.to].isSupply && network.nodes[seg.from].isSupply);
    if (supplySegs.length > 0) {
      for (let i = 0; i < count; i++) {
        const entry = supplySegs[i % supplySegs.length];
        segmentIndices[i] = entry.idx;
        progress[i] = jitter(i + 7);
        flags[i] = 0;
        exitProgress[i] = 0;
        roomProgress[i] = 0;
      }
    } else {
      for (let i = 0; i < count; i++) respawnAtUnit(i);
    }
  }

  /**
   * Pick the next segment for a junction node. `particleIdx` is used for
   * deterministic round-robin distribution across open floors (BUG-1 fix).
   */
  function pickNextSegment(node: DuctNode, params: AirflowParams, particleIdx: number): number {
    const out = network.getOutgoingSegments(node.id);
    if (out.length === 0) return -1;

    // At a supply junction: DISTRIBUTE across ALL reachable floors (this floor
    // and above) that have an open grill — round-robin by particle index so
    // recycled particles spread through the whole building instead of always
    // returning to floor 0. Choosing an upper floor routes up the riser; the
    // decision repeats at the next junction with the remaining floors.
    if (node.isSupply && node.id.startsWith('supply-junc-')) {
      const currentFloor = Number(node.id.split('-')[2]);
      const maxFloor = Math.max(
        ...network.supplyGrillIds.map(id => network.floorOfGrill(id)),
        0,
      );
      const openFloors: number[] = [];
      for (let f = currentFloor; f <= maxFloor; f++) {
        const floorOpen = network.supplyGrillIds.some(
          id => network.floorOfGrill(id) === f && params.grillOpen[id],
        );
        if (floorOpen) openFloors.push(f);
      }

      if (openFloors.length > 0) {
        const targetFloor = openFloors[particleIdx % openFloors.length];
        if (targetFloor === currentFloor) {
          // This floor chosen → drop into our own branch
          const branch = out.find(seg => seg.to.startsWith('dist-s-'));
          if (branch) return segIndexById.get(branch.id) ?? -1;
        }
        // Upper floor chosen → continue up the riser
        const riserUp = out.find(seg => seg.to.startsWith('supply-junc-'));
        if (riserUp) return segIndexById.get(riserUp.id) ?? -1;
      }
      // No open grill above → fallback
      const riserUp = out.find(seg => seg.to.startsWith('supply-junc-'));
      if (riserUp) return segIndexById.get(riserUp.id) ?? -1;
      const fallback = out[0];
      return segIndexById.get(fallback.id) ?? -1;
    }

    // At a supply distribution node (dist-s-*): pick first open grill; if none,
    // the branch is sealed — go back up via the incoming segment (riser).
    if (node.isSupply && node.id.startsWith('dist-s-')) {
      const openGrill = out.find(seg => {
        const grill = network.getNode(seg.to);
        return grill?.type === 'grill' && params.grillOpen[grill.id];
      });
      if (openGrill) return segIndexById.get(openGrill.id) ?? -1;
      const incoming = network.getIncomingSegments(node.id);
      const back = incoming.find(seg => seg.from.startsWith('supply-junc-'));
      if (back) {
        const junc = network.getNode(back.from);
        if (junc) {
          const next = pickNextSegment(junc, params, particleIdx);
          if (next >= 0) return next;
        }
      }
      return -1;
    }

    // Return side: junctions just follow their single outgoing (to unit).
    return segIndexById.get(out[0].id) ?? -1;
  }

  function step(params: AirflowParams, dt: number): void {
    const speed = BASE_SPEED * params.fanSpeed * params.simSpeed;
    const temp = params.targetTemperature ?? DEFAULT_TEMPERATURE;
    const supplyColor = temperatureColor(temp);
    const returnColor = temperatureReturnColor(temp);
    const floorTemps = params.floorTemps ?? [];

    for (let i = 0; i < count; i++) {
      // ── ROOM particles — propagating through the floor volume ──
      if (flags[i] & ROOM) {
        const floor = roomFloor[i];
        const supplyGrillId = `grill-s-${floor}-${roomSupplySlot[i]}`;
        const returnGrillId = roomReturnGrillId(floor, i);
        // Per-particle variation: each index spreads through the room volume
        // (deterministic) instead of following the same center ribbon.
        const variation = (jitter(i + 13) * 2) - 1; // 0..0.9 → [-0.8, 0.8]
        const path = buildRoomPath(network, supplyGrillId, returnGrillId, variation);
        const roomSpeed = ROOM_SPEED * params.fanSpeed * params.simSpeed;
        roomProgress[i] += (roomSpeed * dt) / path.length;

        const p = clamp(roomProgress[i], 0, 1);
        const pos = roomPositionAt(path, p);
        positions[i * 3] = pos.x;
        positions[i * 3 + 1] = pos.y;
        positions[i * 3 + 2] = pos.z;

        // Color drifts from the duct air toward the FLOOR's current temp as
        // the puff mixes with the room (connects to ThermalModel).
        const floorTemp = floorTemps[floor] ?? temp;
        const roomColor = temperatureColor(floorTemp);
        const mix = p * 0.8;
        colors[i * 3] = lerp(supplyColor[0], roomColor[0], mix);
        colors[i * 3 + 1] = lerp(supplyColor[1], roomColor[1], mix);
        colors[i * 3 + 2] = lerp(supplyColor[2], roomColor[2], mix);

        if (roomProgress[i] >= 1) {
          // Collected by the return grill of the same floor → closed loop
          enterReturnGrill(i, returnGrillId);
        }
        continue;
      }

      // ── Legacy EXITING (kept for API compat; engine no longer emits it) ──
      if (flags[i] & EXITING) {
        exitProgress[i] += 3.5 * dt;
        const seg = network.segments[segmentIndices[i]];
        const grillNode = network.nodes[seg.to];
        const p = clamp(exitProgress[i], 0, 1);
        const outward = grillNode.position.z >= 0 ? 1 : -1;
        positions[i * 3] = grillNode.position.x;
        positions[i * 3 + 1] = grillNode.position.y + p * 0.8;
        positions[i * 3 + 2] = grillNode.position.z + outward * p * 1.4;
        colors[i * 3] = lerp(supplyColor[0], 1, p * 0.8);
        colors[i * 3 + 1] = lerp(supplyColor[1], 1, p * 0.8);
        colors[i * 3 + 2] = lerp(supplyColor[2], 1, p * 0.8);
        if (exitProgress[i] >= 1) respawnAtUnit(i);
        continue;
      }

      if (params.fanSpeed <= 0) continue;

      const seg = network.segments[segmentIndices[i]];
      const from = network.nodes[seg.from];
      const to = network.nodes[seg.to];

      progress[i] += (speed * dt) / seg.length;

      // ── Arrival handling ──
      if (progress[i] >= 1) {
        if (to.type === 'grill') {
          if (to.isSupply) {
            const enteredRoom = handleSupplyGrill(to, i, params);
            if (!enteredRoom) {
              const next = pickNextSegment(from, params, i);
              if (next >= 0) {
                segmentIndices[i] = next;
                progress[i] = 0;
              } else {
                respawnAtUnit(i);
              }
            } else {
              progress[i] = 0;
            }
          } else {
            // Return grill: if CLOSED the air cannot enter — redirect; if
            // open, follow the single outgoing back toward the riser.
            if (!params.grillOpen[to.id]) {
              const supplyFloor = to.floor ?? 0;
              routeBackToReturn(i, supplyFloor, params);
            } else {
              const next = pickNextSegment(to, params, i);
              if (next >= 0) {
                segmentIndices[i] = next;
                progress[i] = 0;
              } else {
                respawnAtUnit(i);
              }
            }
          }
        } else {
          const next = pickNextSegment(to, params, i);
          if (next >= 0) {
            segmentIndices[i] = next;
            progress[i] = 0;
          } else {
            respawnAtUnit(i);
          }
        }
      }

      // ── Write position (lerp along current segment) ──
      const t = clamp(progress[i], 0, 1);
      positions[i * 3] = lerp(from.position.x, to.position.x, t);
      positions[i * 3 + 1] = lerp(from.position.y, to.position.y, t);
      positions[i * 3 + 2] = lerp(from.position.z, to.position.z, t);

      // ── Write color by side (temperature-driven) ──
      const isReturn = !to.isSupply || to.id.startsWith('dist-r-') || to.id.startsWith('ret-') ||
        to.id.startsWith('grill-r-');
      const col = isReturn ? returnColor : supplyColor;
      colors[i * 3] = col[0];
      colors[i * 3 + 1] = col[1];
      colors[i * 3 + 2] = col[2];
    }
  }

  return {
    count,
    positions,
    colors,
    segmentIndices,
    progress,
    flags,
    exitProgress,
    roomFloor,
    roomProgress,
    roomSupplySlot,
    step,
  };
}