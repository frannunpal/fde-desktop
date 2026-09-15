/**
 * SimulationEngine — Advances citizen state per simulation tick
 *
 * Ticks are driven by real elapsed time × timeSpeed (same source as
 * useDayNightCycle). Each tick:
 * - resolves every citizen's activity from the schedule
 * - when activity changes, assigns a destination and computes a path
 * - interpolates position along the path at walking speed
 * - emits events only on transitions/arrivals (no per-tick spam)
 */

import { Vector2 } from 'three';
import type { Building } from '../../Domain/Entities/Building';
import type { Citizen, Activity } from '../../Domain/Entities/Citizen';
import { getActivity } from '../../Domain/Entities/CitizenSchedule';
import { PolygonUtil } from '../../Domain/Geometry/PolygonUtil';
import type { RoadGraphData } from '../../Domain/Geometry/RoadGraphData';
import { Pathfinder, positionAlongPath } from '../../Domain/Geometry/Pathfinder';
import { murmurHash3 } from '../UseCases/SeededRandom';
import type { SimulationEvent } from '../../Domain/Events/SimulationEvent';
import { createEvent } from '../../Domain/Events/SimulationEvent';

/** Walking speed in world units per sim hour (~5 km/h) */
const WALK_SPEED = (5 * 1000) / 60; // 5 km/h = 5000 m / 60 min → per hour

/**
 * Maximum |delta hours| for which per-citizen transition events are emitted.
 * A timeline seek jumps many hours in one tick (measured: 12h→19h burst ~7800
 * events with 3900 citizens) — those intermediate transitions are not what the
 * user is watching, and each event lands in the log + persistence write.
 * Ticks with |hours| > this resolve state directly (no event spam). Normal
 * playback ticks are 0.25–1h, well under the threshold.
 */
export const MAX_TICK_DELTA_FOR_EVENTS = 4;

export interface CitizenState {
  citizen: Citizen;
  /** Current activity */
  activity: Activity;
  /** Current position (world space) */
  position: Vector2;
  /** Target building for the current activity (null = none) */
  targetBuildingId: string | null;
  /** Polyline path to walk */
  path: Vector2[];
  /** Distance travelled along the current path (world units) */
  distanceTravelled: number;
  /** Total length of the current path */
  pathLength: number;
  /** Whether the citizen is at their destination */
  atDestination: boolean;
}

export interface SimulationSnapshot {
  citizens: CitizenState[];
  /** Events emitted this tick (transitions/arrivals only) */
  events: SimulationEvent[];
}

/**
 * Compute the centroid of a building footprint (world space).
 * Delegates to PolygonUtil.averagePoint — the existing polygon centroid helper.
 */
export function buildingCentroid(building: Pick<Building, 'footprint'>): Vector2 {
  return PolygonUtil.averagePoint(building.footprint);
}

export class SimulationEngine {
  private buildingById = new Map<string, Building>();
  private pathfinder: Pathfinder;

  constructor(buildings: Building[], roadGraph: RoadGraphData) {
    this.pathfinder = new Pathfinder(roadGraph);
    for (const b of buildings) this.buildingById.set(b.id, b);
  }

  /**
   * Initialize citizen states at their home building.
   */
  initialize(citizens: Citizen[]): SimulationSnapshot {
    const states: CitizenState[] = [];
    const events: SimulationEvent[] = [];

    for (const citizen of citizens) {
      const home = this.buildingById.get(citizen.homeBuildingId);
      const position = home ? buildingCentroid(home) : new Vector2(0, 0);

      states.push({
        citizen,
        activity: 'home',
        position,
        targetBuildingId: citizen.homeBuildingId,
        path: [position.clone()],
        distanceTravelled: 0,
        pathLength: 0,
        atDestination: true,
      });

      events.push(
        createEvent(
          'citizen.move',
          0,
          'citizen.spawn',
          { citizenName: citizen.name, buildingId: citizen.homeBuildingId },
          { citizenId: citizen.id, buildingId: citizen.homeBuildingId },
        ),
      );
    }

    return { citizens: states, events };
  }

  /**
   * Advance the simulation by `hours` (simulated time delta).
   * Returns updated states + events for this tick.
   */
  tick(states: CitizenState[], timeOfDay: number, hours: number): SimulationSnapshot {
    const events: SimulationEvent[] = [];
    // Seeks (large deltas) resolve state without emitting transition events —
    // they represent hours of un-watched simulation and would flood the log.
    const emitEvents = Math.abs(hours) <= MAX_TICK_DELTA_FOR_EVENTS;

    for (const state of states) {
      const { citizen } = state;
      const activity = getActivity(timeOfDay, citizen);

      // Activity changed → new destination
      if (activity !== state.activity) {
        state.activity = activity;
        if (emitEvents) {
          events.push(
            createEvent(
              'citizen.activity',
              timeOfDay,
              `activity.${activity}`,
              { citizenName: citizen.name, activity },
              { citizenId: citizen.id, buildingId: citizen.homeBuildingId },
            ),
          );
        }

        const dest = this.destinationFor(activity, timeOfDay, citizen, state);
        state.path = this.pathfinder.findPath(state.position, dest);
        state.targetBuildingId = this.targetFor(activity, timeOfDay, citizen);
        state.distanceTravelled = 0;
        state.pathLength = this.pathLength(state.path);
        state.atDestination = state.pathLength <= 0.01;
      }

      // Walk along path
      if (!state.atDestination) {
        // Clamp to >= 0: reverse ticks (rewind) would make distanceTravelled
        // negative → positionAlongPath extrapolates outside the segment
        // (lerp t < 0) → NaN/gigantic positions poison the R3F buffers and
        // hang the app. At 0 the citizen waits at the path origin until the
        // clock moves forward again.
        state.distanceTravelled = Math.max(0, state.distanceTravelled + WALK_SPEED * hours);
        if (state.distanceTravelled >= state.pathLength) {
          // Arrived
          state.position = state.path[state.path.length - 1].clone();
          state.atDestination = true;
          if (emitEvents) {
            const destBuilding = state.targetBuildingId
              ? this.buildingById.get(state.targetBuildingId)
              : undefined;
            const destinationName =
              destBuilding?.attributes.buildingCode ?? state.targetBuildingId ?? 'home';
            events.push(
              createEvent(
                'citizen.move',
                timeOfDay,
                'citizen.arrived',
                {
                  citizenName: citizen.name,
                  buildingId: state.targetBuildingId ?? undefined,
                  buildingName: destinationName,
                },
                { citizenId: citizen.id, buildingId: state.targetBuildingId ?? undefined },
              ),
            );
          }
        } else {
          state.position = positionAlongPath(state.path, state.distanceTravelled);
        }
      }
    }

    return { citizens: states, events };
  }

  private destinationFor(
    activity: Activity,
    timeOfDay: number,
    citizen: Citizen,
    state: CitizenState,
  ): Vector2 {
    if (activity === 'sleeping' || activity === 'home') {
      const home = this.buildingById.get(citizen.homeBuildingId);
      return home ? buildingCentroid(home) : state.position.clone();
    }
    if (activity === 'working' && citizen.workBuildingId) {
      const work = this.buildingById.get(citizen.workBuildingId);
      return work ? buildingCentroid(work) : state.position.clone();
    }
    if (activity === 'commuting') {
      // Commuting AM (07:00-08:00) → work; PM (19:00-20:00) → home
      const hour = ((timeOfDay % 24) + 24) % 24;
      const goHome = hour >= 19;
      if (goHome) {
        const home = this.buildingById.get(citizen.homeBuildingId);
        return home ? buildingCentroid(home) : state.position.clone();
      }
      const work = citizen.workBuildingId
        ? this.buildingById.get(citizen.workBuildingId)
        : undefined;
      return work ? buildingCentroid(work) : state.position.clone();
    }
    // leisure: wander deterministically near home (hash of citizen id →
    // stable offset — NO Math.random: same seed must reproduce the same sim)
    const home = this.buildingById.get(citizen.homeBuildingId);
    const base = home ? buildingCentroid(home) : state.position.clone();
    const seed = murmurHash3(citizen.id) / 0xffffffff; // normalize to [0, 1)
    const angle = seed * 2 * Math.PI;
    const radius = 10 + (seed % 40); // 10–50 units
    return base.clone().add(new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }

  private targetFor(activity: Activity, timeOfDay: number, citizen: Citizen): string | null {
    if (activity === 'sleeping' || activity === 'home') return citizen.homeBuildingId;
    if (activity === 'working') return citizen.workBuildingId;
    if (activity === 'commuting') {
      // Commuting PM (19:00-20:00) → home; AM → work
      const hour = ((timeOfDay % 24) + 24) % 24;
      return hour >= 19 ? citizen.homeBuildingId : citizen.workBuildingId;
    }
    return null;
  }

  private pathLength(path: Vector2[]): number {
    let total = 0;
    for (let i = 1; i < path.length; i++) total += path[i].distanceTo(path[i - 1]);
    return total;
  }
}
