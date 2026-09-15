import { describe, it, expect, beforeEach } from 'vitest';
import { useSimulationStore } from './simulationStore';
import { createCitizen } from '../../Domain/Entities/Citizen';
import { Vector2 } from 'three';

function makeCitizen(id: string) {
  return createCitizen({
    id,
    name: 'Ana',
    homeBuildingId: 'home',
    workBuildingId: 'work',
    jobTitle: 'Camarera',
    salary: 1800,
    jobType: 'COM',
  });
}

function makeState(citizenId = 'c1') {
  return {
    citizen: makeCitizen(citizenId),
    activity: 'home' as const,
    position: new Vector2(1, 1),
    targetBuildingId: null,
    path: [new Vector2(1, 1)],
    distanceTravelled: 0,
    pathLength: 0,
    atDestination: true,
  };
}

beforeEach(() => {
  useSimulationStore.getState().reset();
});

describe('simulationStore', () => {
  it('has default values', () => {
    const state = useSimulationStore.getState();
    expect(state.citizens).toEqual([]);
    expect(state.citizenStates).toEqual([]);
    expect(state.citizensEnabled).toBe(true);
    expect(state.initialized).toBe(false);
    expect(state.metrics).toEqual({
      gdp: 0,
      employmentRate: 0,
      consumption: 0,
      population: 0,
      period: 0,
    });
  });

  it('setCitizens stores population and updates metrics.population', () => {
    useSimulationStore.getState().setCitizens([makeCitizen('c1'), makeCitizen('c2')]);
    const state = useSimulationStore.getState();
    expect(state.citizens).toHaveLength(2);
    expect(state.metrics.population).toBe(2);
  });

  it('setCitizenStates stores per-tick states', () => {
    const states = [makeState()];
    useSimulationStore.getState().setCitizenStates(states);
    expect(useSimulationStore.getState().citizenStates).toHaveLength(1);
    expect(useSimulationStore.getState().citizenStates[0].activity).toBe('home');
  });

  it('setCitizensEnabled toggles visibility', () => {
    useSimulationStore.getState().setCitizensEnabled(false);
    expect(useSimulationStore.getState().citizensEnabled).toBe(false);
    useSimulationStore.getState().setCitizensEnabled(true);
    expect(useSimulationStore.getState().citizensEnabled).toBe(true);
  });

  it('setMetrics merges partial metrics', () => {
    useSimulationStore.getState().setCitizens([makeCitizen('c1')]);
    useSimulationStore.getState().setMetrics({ gdp: 5000, employmentRate: 0.5 });
    const m = useSimulationStore.getState().metrics;
    expect(m.gdp).toBe(5000);
    expect(m.employmentRate).toBe(0.5);
    expect(m.consumption).toBe(0); // untouched
    expect(m.population).toBe(1); // preserved from setCitizens
  });

  it('setInitialized marks simulation ready', () => {
    useSimulationStore.getState().setInitialized(true);
    expect(useSimulationStore.getState().initialized).toBe(true);
  });

  it('reset restores all defaults', () => {
    useSimulationStore.getState().setCitizens([makeCitizen('c1')]);
    useSimulationStore.getState().setCitizenStates([makeState()]);
    useSimulationStore.getState().setMetrics({ gdp: 999 });
    useSimulationStore.getState().setInitialized(true);
    useSimulationStore.getState().setCitizensEnabled(false);

    useSimulationStore.getState().reset();
    const state = useSimulationStore.getState();
    expect(state.citizens).toEqual([]);
    expect(state.citizenStates).toEqual([]);
    expect(state.citizensEnabled).toBe(true);
    expect(state.initialized).toBe(false);
    expect(state.metrics.gdp).toBe(0);
  });
});
