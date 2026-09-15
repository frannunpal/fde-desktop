/**
 * useSimulation — Orchestrates the city simulation (FASE 7)
 *
 * Wires the pieces together, all inside packages/cities:
 *   1. When a city finishes generating (generation.status === 'done'),
 *      builds the population (PopulationGenerator) and initializes the
 *      SimulationEngine with home positions.
 *   2. As timeOfDay changes (clock driven by useDayNightCycle + citiesStore),
 *      ticks the engine with the signed delta — forward, reverse, or paused.
 *   3. At each 18:00 crossing, runs the EconomyEngine (payday) and records
 *      metrics.
 *   4. All events emitted by both engines go to simulationLogStore.
 *
 * View-independent: it only reads citiesStore + simulationStore.
 */

import { useEffect, useRef } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useSimulationStore } from '../../Infrastructure/Stores/simulationStore';
import { useSimulationLogStore } from '../../Infrastructure/Stores/simulationLogStore';
import { generatePopulation } from '../../Application/UseCases/PopulationGenerator';
import { SimulationEngine } from '../../Application/Services/SimulationEngine';
import { EconomyEngine } from '../../Application/Services/EconomyEngine';
import type { CitizenState } from '../../Application/Services/SimulationEngine';

/** Hour of day when the economy pays salaries (matches EconomyEngine) */
const PAYDAY_HOUR = 18;

export function useSimulation() {
  const status = useCitiesStore(s => s.generation.status);
  const seed = useCitiesStore(s => s.seed);
  const buildings = useCitiesStore(s => s.buildings);
  const roadGraph = useCitiesStore(s => s.roadGraph);
  const timeOfDay = useCitiesStore(s => s.timeOfDay);

  // Engine instances survive across renders; rebuilt when the city changes.
  const simEngineRef = useRef<SimulationEngine | null>(null);
  const economyRef = useRef<EconomyEngine | null>(null);
  const citizensRef = useRef<CitizenState[]>([]);
  const prevTimeRef = useRef<number | null>(null);
  const lastPaydayRef = useRef<number>(-1);

  // ── Rebuild on generation done / seed change ────────────────────────────
  useEffect(() => {
    if (status !== 'done' || buildings.length === 0) return;

    const sim = useSimulationStore.getState();
    sim.reset();
    sim.setInitialized(false);

    const population = generatePopulation(buildings, seed);
    sim.setCitizens(population.citizens);

    if (roadGraph) {
      const engine = new SimulationEngine(buildings, roadGraph);
      const init = engine.initialize(population.citizens);
      simEngineRef.current = engine;
      citizensRef.current = init.citizens;
      sim.setCitizenStates(init.citizens);

      const log = useSimulationLogStore.getState();
      // Batch the spawn events — one persist write instead of 4000+
      // (per-event persist serializes the whole array → O(n²) main-thread freeze).
      log.emitBatch(init.events);

      economyRef.current = new EconomyEngine(buildings);
      sim.setInitialized(true);
    } else {
      // No road network → simulation cannot run; leave disabled.
      simEngineRef.current = null;
    }

    prevTimeRef.current = null;
    lastPaydayRef.current = -1;
    // Rebuild only when the city or its seed changes.
  }, [status, seed, buildings, roadGraph]);

  // ── Tick engine as the clock moves ──────────────────────────────────────
  useEffect(() => {
    const sim = useSimulationStore.getState();
    if (!sim.initialized) return;
    const engine = simEngineRef.current;
    if (!engine) return;

    const prev = prevTimeRef.current;
    prevTimeRef.current = timeOfDay;

    // First observation after rebuild: no delta to tick.
    if (prev === null) return;

    // Signed shortest delta — handles wrap-around midnight and reverse.
    let delta = timeOfDay - prev;
    if (delta > 12) delta -= 24;
    if (delta < -12) delta += 24;
    if (delta === 0) return;

    const log = useSimulationLogStore.getState();
    const snap = engine.tick(citizensRef.current, timeOfDay, delta);
    citizensRef.current = snap.citizens;
    sim.setCitizenStates(snap.citizens);
    // Batch tick events (activity transitions for thousands of citizens).
    log.emitBatch(snap.events);

    // Economy: payday when this slice crosses 18:00 (only once per crossing).
    const crossedPayday =
      lastPaydayRef.current !== Math.floor(timeOfDay / 24) &&
      delta > 0 &&
      thisCrossesPayday(prev, timeOfDay);
    if (crossedPayday && economyRef.current) {
      lastPaydayRef.current = Math.floor(timeOfDay / 24);
      const day = economyRef.current.tick(
        snap.citizens.map(s => s.citizen),
        timeOfDay,
        delta,
      );
      sim.setMetrics(day.metrics);
      for (const evt of day.events) log.emitEvent(evt);
    }
  }, [timeOfDay]);
}

/** True when the interval [from, to] (wrapping) includes the payday hour */
function thisCrossesPayday(from: number, to: number): boolean {
  const start = ((from % 24) + 24) % 24;
  const end = ((to % 24) + 24) % 24;
  if (start <= end) {
    return PAYDAY_HOUR >= start && PAYDAY_HOUR < end;
  }
  return PAYDAY_HOUR >= start || PAYDAY_HOUR < end;
}
