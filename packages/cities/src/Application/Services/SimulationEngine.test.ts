import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { createCitizen } from '../../Domain/Entities/Citizen';
import { SimulationEngine, buildingCentroid, MAX_TICK_DELTA_FOR_EVENTS } from './SimulationEngine';
import { createMockBuildingWithCode, createMockRoadLoop } from '../../test/testFactories';
import { createEvent } from '../../Domain/Events/SimulationEvent';

// Reuse shared factories instead of duplicating local helpers (DRY).
function makeBuilding(id: string, code: string, x: number, y: number, residents = 0) {
  return createMockBuildingWithCode(id, code, { residents, neighborhoodId: 'suburban', x, y });
}
function loopGraph() {
  return createMockRoadLoop();
}

describe('buildingCentroid', () => {
  it('computes the centroid of a footprint', () => {
    const c = buildingCentroid({
      footprint: [new Vector2(0, 0), new Vector2(5, 0), new Vector2(5, 5), new Vector2(0, 5)],
    });
    expect(c.x).toBeCloseTo(2.5);
    expect(c.y).toBeCloseTo(2.5);
  });

  it('handles empty footprints', () => {
    const c = buildingCentroid({ footprint: [] });
    expect(c.x).toBe(0);
    expect(c.y).toBe(0);
  });
});

describe('SimulationEngine', () => {
  let engine: SimulationEngine;
  let home: ReturnType<typeof makeBuilding>;
  let work: ReturnType<typeof makeBuilding>;
  let citizen: ReturnType<typeof createCitizen>;

  beforeEach(() => {
    home = makeBuilding('home', 'RES-0001', 1, 1);
    work = makeBuilding('work', 'COM-0001', 14, 14);
    engine = new SimulationEngine([home, work], loopGraph());
    citizen = createCitizen({
      id: 'c1',
      name: 'Ana',
      homeBuildingId: 'home',
      workBuildingId: 'work',
      jobTitle: 'Camarera',
      salary: 1800,
      jobType: 'COM',
    });
  });

  it('initializes citizens at home', () => {
    const snap = engine.initialize([citizen]);
    expect(snap.citizens).toHaveLength(1);
    expect(snap.citizens[0].activity).toBe('home');
    expect(snap.citizens[0].atDestination).toBe(true);
    expect(snap.events).toHaveLength(1);
    expect(snap.events[0].type).toBe('citizen.move');
  });

  it('starts commuting at 07:00', () => {
    const snap = engine.initialize([citizen]);
    const result = engine.tick(snap.citizens, 7, 0.001);
    const state = result.citizens[0];
    expect(state.activity).toBe('commuting');
    expect(state.atDestination).toBe(false);
  });

  it('emits an activity event on transition', () => {
    const snap = engine.initialize([citizen]);
    const result = engine.tick(snap.citizens, 7, 0.001);
    const activityEvents = result.events.filter(e => e.type === 'citizen.activity');
    expect(activityEvents.length).toBeGreaterThan(0);
    expect(activityEvents[0].messageKey).toBe('activity.commuting');
  });

  it('walks toward the target over ticks', () => {
    const snap = engine.initialize([citizen]);
    const start = snap.citizens[0].position.clone();
    let states = snap.citizens;
    const t1 = engine.tick(states, 8, 0.001);
    states = t1.citizens;
    const t2 = engine.tick(states, 8, 0.5);
    const state = t2.citizens[0];
    expect(state.position.distanceTo(start)).toBeGreaterThan(0);
  });

  it('arrives at work building during work hours', () => {
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 8, 0.001).citizens;
    states = engine.tick(states, 9, 1).citizens;
    const state = states[0];
    expect(state.activity).toBe('working');
    expect(state.atDestination).toBe(true);
    expect(state.position.distanceTo(new Vector2(15, 15))).toBeLessThan(3);
  });

  it('does not emit events every tick (only transitions)', () => {
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 7, 0.001).citizens; // → commuting (event)
    const quiet = engine.tick(states, 7.01, 0.001);
    const activityEvents = quiet.events.filter(e => e.type === 'citizen.activity');
    expect(activityEvents).toHaveLength(0);
  });

  it('returns home after work (19:00 commuting → home)', () => {
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 8, 0.001).citizens;
    states = engine.tick(states, 9, 2).citizens; // arrive at work
    expect(states[0].atDestination).toBe(true);

    states = engine.tick(states, 19, 0.001).citizens;
    expect(states[0].activity).toBe('commuting');
    expect(states[0].targetBuildingId).toBe('home');

    states = engine.tick(states, 19, 2).citizens;
    expect(states[0].atDestination).toBe(true);
    expect(states[0].position.distanceTo(new Vector2(2, 2))).toBeLessThan(3);
  });

  it('arrived events include the destination building code', () => {
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 8, 0.001).citizens; // → commuting
    const result = engine.tick(states, 9, 2); // arrive at work (COM-0001)
    const arrived = result.events.find(e => e.messageKey === 'citizen.arrived');
    expect(arrived).toBeDefined();
    // The destination code is exposed for the log translation ("arrived at X")
    expect(arrived?.data.buildingName).toBe('COM-0001');
    expect(arrived?.data.buildingId).toBe('work');
  });

  it('activity events carry the schedule band messageKey (activity.*)', () => {
    const snap = engine.initialize([citizen]);
    const result = engine.tick(snap.citizens, 20, 0.001); // leisure band
    const evt = result.events.find(e => e.type === 'citizen.activity');
    expect(evt).toBeDefined();
    // The i18n namespace cityLog defines activity.leisure at the root:
    expect(evt?.messageKey).toBe('activity.leisure');
  });

  it('large ticks (timeline seeks) resolve state without transition events', () => {
    // A seek jumps many hours (e.g. 12h → 19h = delta 7). Per-citizen
    // transitions in un-watched hours flood the log (~7800 events with 3900
    // citizens) — the engine must resolve state directly instead.
    expect(MAX_TICK_DELTA_FOR_EVENTS).toBeLessThan(7);
    const snap = engine.initialize([citizen]);
    engine.tick(snap.citizens, 12, 12); // stabilise in work band (delta > 4 → no events)
    const result = engine.tick(snap.citizens, 19, 7); // work → commuting, big delta
    expect(result.events).toHaveLength(0);
    expect(result.citizens[0].activity).toBe('commuting');
    expect(result.citizens[0].targetBuildingId).toBe('home'); // PM commuting → home
  });

  it('small ticks still emit transition events (playback)', () => {
    const snap = engine.initialize([citizen]);
    const result = engine.tick(snap.citizens, 7, 0.001); // home → commuting, small delta
    const activityEvents = result.events.filter(e => e.type === 'citizen.activity');
    expect(activityEvents.length).toBeGreaterThan(0);
    expect(activityEvents[0].messageKey).toBe('activity.commuting');
  });

  it('reverse ticks never make distanceTravelled negative (rewind safety)', () => {
    // Start commuting so the citizen is walking a path…
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 7, 0.001).citizens; // → commuting (has a path)
    const walking = states[0];
    expect(walking.atDestination).toBe(false);

    // …then rewind hard: distanceTravelled must clamp to 0, never negative.
    states = engine.tick(states, 6, -5).citizens;
    expect(states[0].distanceTravelled).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(states[0].position.x)).toBe(true);
    expect(Number.isFinite(states[0].position.y)).toBe(true);

    // Forward again resumes from the (clamped) origin — no NaN pollution.
    states = engine.tick(states, 7, 0.5).citizens;
    expect(Number.isFinite(states[0].position.x)).toBe(true);
    expect(Number.isFinite(states[0].position.y)).toBe(true);
  });

  it('arrived events always carry a building name (never "arrived at")', () => {
    // A citizen arriving at a destination must get a readable buildingName —
    // never undefined → i18n "arrived at {{buildingName}}" would render empty.
    const snap = engine.initialize([citizen]);
    let states = snap.citizens;
    states = engine.tick(states, 7, 0.001).citizens; // start commuting
    // Walk in small ticks (<= MAX_TICK_DELTA so events emit) until arrival.
    let arrived: ReturnType<typeof createEvent> | undefined;
    for (let i = 1; i <= 60 && !arrived; i++) {
      const snap2 = engine.tick(states, 7 + i * 0.25, 0.25);
      states = snap2.citizens;
      arrived = snap2.events.find(e => e.messageKey === 'citizen.arrived');
    }
    expect(arrived).toBeDefined();
    expect(arrived?.data.buildingName).toBeDefined();
    expect(String(arrived?.data.buildingName).length).toBeGreaterThan(0);
  });
});
