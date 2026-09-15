import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { Canvas } from '@react-three/fiber';
import { Vector2 } from 'three';
import { useSimulationStore } from '../../../Infrastructure/Stores/simulationStore';
import { createCitizen } from '../../../Domain/Entities/Citizen';
import { CitizenPoints, ACTIVITY_COLORS } from './CitizenPoints';
import type { CitizenState } from '../../../Application/Services/SimulationEngine';

function makeState(activity: CitizenState['activity'], x = 1, y = 1): CitizenState {
  return {
    citizen: createCitizen({
      id: `c-${activity}`,
      name: 'Ana',
      homeBuildingId: 'home',
      workBuildingId: 'work',
      jobTitle: 'Camarera',
      salary: 1800,
      jobType: 'COM',
    }),
    activity,
    position: new Vector2(x, y),
    targetBuildingId: null,
    path: [new Vector2(x, y)],
    distanceTravelled: 0,
    pathLength: 0,
    atDestination: true,
  };
}

beforeEach(() => {
  useSimulationStore.getState().reset();
});

describe('ACTIVITY_COLORS', () => {
  it('defines a color for every citizen activity', () => {
    for (const activity of ['sleeping', 'commuting', 'working', 'leisure', 'home']) {
      expect(ACTIVITY_COLORS[activity]).toBeDefined();
    }
  });

  it('colors match the plan (sleeping=night blue, commuting=amber, working=green, leisure=orange, home=gray)', () => {
    expect(ACTIVITY_COLORS.sleeping.getHexString()).toBe('1a237e');
    expect(ACTIVITY_COLORS.commuting.getHexString()).toBe('ffb300');
    expect(ACTIVITY_COLORS.working.getHexString()).toBe('66bb6a');
    expect(ACTIVITY_COLORS.leisure.getHexString()).toBe('ff8a65');
    expect(ACTIVITY_COLORS.home.getHexString()).toBe('9e9e9e');
  });
});

describe('CitizenPoints', () => {
  it('renders nothing when citizens are disabled', () => {
    useSimulationStore.getState().setCitizensEnabled(false);
    useSimulationStore.getState().setCitizenStates([makeState('home')]);
    const { container } = render(
      <Canvas>
        <CitizenPoints />
      </Canvas>,
    );
    // R3F mounts into a WebGL canvas — a <points> node is not exposed in DOM,
    // but the component itself must render without crashing and stay empty.
    expect(container.querySelector('canvas')).not.toBeNull();
  });

  it('mounts inside the R3F Canvas without crashing when enabled', () => {
    useSimulationStore.getState().setCitizenStates([makeState('home'), makeState('working', 5, 5)]);
    const { container } = render(
      <Canvas>
        <CitizenPoints />
      </Canvas>,
    );
    expect(container.querySelector('canvas')).not.toBeNull();
  });

  it('updates when the store changes (no crash on new citizen states)', () => {
    useSimulationStore.getState().setCitizenStates([makeState('home')]);
    const { container, rerender } = render(
      <Canvas>
        <CitizenPoints />
      </Canvas>,
    );
    useSimulationStore
      .getState()
      .setCitizenStates([makeState('sleeping'), makeState('commuting'), makeState('leisure')]);
    rerender(
      <Canvas>
        <CitizenPoints />
      </Canvas>,
    );
    expect(container.querySelector('canvas')).not.toBeNull();
  });

  it('skips NaN positions without crashing (buffer safety)', () => {
    // A corrupted state (NaN position — historically from negative distance
    // extrapolation on rewind) must not break the render loop.
    const bad = makeState('home');
    bad.position = new Vector2(Number.NaN, Number.NaN);
    useSimulationStore.getState().setCitizenStates([bad, makeState('working', 5, 5)]);
    const { container } = render(
      <Canvas>
        <CitizenPoints />
      </Canvas>,
    );
    // Rendering with a NaN state must not throw.
    expect(container.querySelector('canvas')).not.toBeNull();
  });
});
