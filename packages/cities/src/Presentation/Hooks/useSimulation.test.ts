import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Vector2 } from 'three';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useSimulationStore } from '../../Infrastructure/Stores/simulationStore';
import { useSimulationLogStore } from '../../Infrastructure/Stores/simulationLogStore';
import { createCitizen } from '../../Domain/Entities/Citizen';
import { useSimulation } from './useSimulation';
import type { CitizenState } from '../../Application/Services/SimulationEngine';

// Hoisted so the vi.mock factories (hoisted above imports) can reference them.
const { mockEngine, mockEconomy, mockGeneratePopulation } = vi.hoisted(() => ({
  mockEngine: {
    initialize: vi.fn(),
    tick: vi.fn(),
  },
  mockEconomy: {
    tick: vi.fn(),
  },
  mockGeneratePopulation: vi.fn(),
}));

vi.mock('../../Application/Services/SimulationEngine', async () => {
  const actual = await vi.importActual<
    typeof import('../../Application/Services/SimulationEngine')
  >('../../Application/Services/SimulationEngine');
  return {
    ...actual,
    SimulationEngine: vi.fn().mockImplementation(function () {
      return mockEngine;
    }),
  };
});

vi.mock('../../Application/Services/EconomyEngine', async () => {
  const actual = await vi.importActual<typeof import('../../Application/Services/EconomyEngine')>(
    '../../Application/Services/EconomyEngine',
  );
  return {
    ...actual,
    EconomyEngine: vi.fn().mockImplementation(function () {
      return mockEconomy;
    }),
  };
});

vi.mock('../../Application/UseCases/PopulationGenerator', async () => {
  const actual = await vi.importActual<
    typeof import('../../Application/UseCases/PopulationGenerator')
  >('../../Application/UseCases/PopulationGenerator');
  return {
    ...actual,
    generatePopulation: mockGeneratePopulation,
  };
});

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

function makeState(activity: CitizenState['activity'] = 'home'): CitizenState {
  return {
    citizen: makeCitizen('c1'),
    activity,
    position: new Vector2(1, 1),
    targetBuildingId: null,
    path: [new Vector2(1, 1)],
    distanceTravelled: 0,
    pathLength: 0,
    atDestination: true,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useCitiesStore.getState().reset();
  useSimulationStore.getState().reset();
  useSimulationLogStore.getState().clear();

  mockEngine.initialize.mockReturnValue({
    citizens: [makeState()],
    events: [
      {
        id: 'init-1',
        type: 'citizen.move',
        simTime: 0,
        timestamp: 0,
        messageKey: 'citizen.spawn',
        data: {},
      },
    ],
  });
  mockEngine.tick.mockImplementation(() => ({
    citizens: [makeState('commuting')],
    events: [
      {
        id: 'tick-1',
        type: 'citizen.activity',
        simTime: 8,
        timestamp: 0,
        messageKey: 'activity.commuting',
        data: {},
      },
    ],
  }));
  mockEconomy.tick.mockReturnValue({
    metrics: { gdp: 1000, employmentRate: 1, consumption: 350, population: 1 },
    events: [
      {
        id: 'eco-1',
        type: 'economy.metric',
        simTime: 18,
        timestamp: 0,
        messageKey: 'economy.metrics',
        data: {},
      },
    ],
  });
  mockGeneratePopulation.mockReturnValue({
    citizens: [makeCitizen('c1')],
    jobOccupancy: new Map(),
    jobCapacity: new Map(),
  });
});

// Mark generation as done with a road graph so useSimulation initializes.
function setCityDone() {
  useCitiesStore.setState({
    seed: 'ciudad-test',
    buildings: [
      {
        id: 'home',
        footprint: [new Vector2(0, 0), new Vector2(2, 0), new Vector2(2, 2), new Vector2(0, 2)],
        height: 10,
        roofType: 'flat',
        attributes: {
          residents: 1,
          manager: 'M',
          ipAddress: '10.0.0.1',
          securityLevel: 'low',
          buildingCode: 'RES-0001',
          neighborhoodId: 'n',
        },
      },
    ],
    roadGraph: {
      nodes: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      edges: [{ from: 0, to: 1, length: 10 }],
    },
    generation: { status: 'done', phase: 'complete', progress: 1, error: null },
  });
}

describe('useSimulation', () => {
  it('does not initialize before generation done', () => {
    renderHook(() => useSimulation());
    expect(useSimulationStore.getState().initialized).toBe(false);
  });

  it('generates population and initializes engine when city is done', async () => {
    renderHook(() => useSimulation());
    act(() => {
      setCityDone();
    });
    expect(mockGeneratePopulation).toHaveBeenCalled();
    expect(useSimulationStore.getState().initialized).toBe(true);
    expect(useSimulationStore.getState().citizens).toHaveLength(1);
    expect(useSimulationStore.getState().citizenStates).toHaveLength(1);
  });

  it('emits init events to the log', async () => {
    renderHook(() => useSimulation());
    act(() => {
      setCityDone();
    });
    const events = useSimulationLogStore.getState().events;
    expect(events.some(e => e.messageKey === 'citizen.spawn')).toBe(true);
  });

  it('ticks the engine when timeOfDay changes', async () => {
    renderHook(() => useSimulation());
    act(() => {
      setCityDone();
    });
    expect(mockEngine.tick).not.toHaveBeenCalled();
    // First change after init is discarded (prev === null — "first observation").
    act(() => {
      useCitiesStore.setState({ timeOfDay: 8 });
    });
    expect(mockEngine.tick).not.toHaveBeenCalled();
    // Second change ticks with a real delta.
    act(() => {
      useCitiesStore.setState({ timeOfDay: 9 });
    });
    expect(mockEngine.tick).toHaveBeenCalled();
    expect(useSimulationStore.getState().citizenStates[0].activity).toBe('commuting');
  });

  it('runs the economy when the clock crosses 18:00', async () => {
    renderHook(() => useSimulation());
    act(() => {
      setCityDone();
    });
    // First change discarded; then cross INTO the payday hour (18:00 inclusive start).
    act(() => {
      useCitiesStore.setState({ timeOfDay: 12 });
    });
    act(() => {
      useCitiesStore.setState({ timeOfDay: 18.5 });
    });
    expect(mockEconomy.tick).toHaveBeenCalled();
    expect(useSimulationStore.getState().metrics.gdp).toBe(1000);
    const logEvents = useSimulationLogStore.getState().events;
    expect(logEvents.some(e => e.type === 'economy.metric')).toBe(true);
  });

  it('handles reverse time (delta < 0) without running payday', async () => {
    renderHook(() => useSimulation());
    act(() => {
      setCityDone();
    });
    act(() => {
      useCitiesStore.setState({ timeOfDay: 12 });
    });
    act(() => {
      useCitiesStore.setState({ timeOfDay: 9 });
    });
    expect(mockEngine.tick).toHaveBeenCalled();
    act(() => {
      useCitiesStore.setState({ timeOfDay: 6 });
    });
    expect(mockEngine.tick).toHaveBeenCalled();
    expect(mockEconomy.tick).not.toHaveBeenCalled();
  });
});
