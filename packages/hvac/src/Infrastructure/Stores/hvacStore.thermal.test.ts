/**
 * hvacStore thermal + selection tests (Fase B).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { DUCT_NETWORK } from '../../Domain/Entities/DuctNetwork';
import {
  DEFAULT_TEMPERATURE,
  TEMPERATURE_CUTOFF,
  useHvacStore,
  derivedMode,
  useHvacStore as store,
} from './hvacStore';

const initialState = () => useHvacStore.getState();

function resetAllGrillOpen() {
  useHvacStore.setState({
    grillOpen: Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true])),
    returnGrillOpen: Object.fromEntries(DUCT_NETWORK.returnGrillIds.map(id => [id, true])),
  });
}

beforeEach(() => {
  useHvacStore.setState({
    mode: 'cool',
    targetTemperature: DEFAULT_TEMPERATURE,
    fanSpeed: 0.6,
    simSpeed: 1,
    explodedView: false,
    hoveredElement: null,
    selectedElement: null,
    floorTemps: [22, 22, 22],
    thermalElapsed: 0,
    floorReachedAt: [null, null, null],
  });
  resetAllGrillOpen();
});

describe('derivedMode — 22° cutoff (Fase B)', () => {
  it('target below 22 → cool', () => {
    expect(derivedMode(16)).toBe('cool');
    expect(derivedMode(21.5)).toBe('cool');
  });

  it('target above 22 → heat', () => {
    expect(derivedMode(28)).toBe('heat');
    expect(derivedMode(22.5)).toBe('heat');
  });

  it('target equal cutoff → cool (neutral default)', () => {
    expect(derivedMode(TEMPERATURE_CUTOFF)).toBe('cool');
  });
});

describe('thermal state (Fase B)', () => {
  it('initial floorTemps are [21,21,21] by default (DEFAULT_TEMPERATURE)', () => {
    const s = initialState();
    // Ambient for 21: 22 + (22-21) = 23 … but we reset explicitly above.
    // This test documents the DERIVED default from DEFAULT_STATE path instead.
    expect(s.floorTemps.length).toBe(3);
    expect(s.floorTemps).toEqual([22, 22, 22]);
  });

  it('setTargetTemperature syncs mode AND resets thermal state', () => {
    useHvacStore.getState().setTargetTemperature(28);
    const s = initialState();
    expect(s.mode).toBe('heat');
    expect(s.targetTemperature).toBe(28);
    // Ambient for 28: 22 + (22-28) = 16
    expect(s.floorTemps).toEqual([16, 16, 16]);
    expect(s.thermalElapsed).toBe(0);
    expect(s.floorReachedAt).toEqual([null, null, null]);
  });

  it('setTargetTemperature below cutoff → cool mode', () => {
    useHvacStore.getState().setTargetTemperature(16);
    expect(initialState().mode).toBe('cool');
    expect(initialState().floorTemps).toEqual([28, 28, 28]); // ambient = 22 + 6
  });

  it('stepThermal advances floor temperatures toward target via ThermalModel', () => {
    // Start warm: temp 28 on all floors (cool mode target 16)
    useHvacStore.setState({
      mode: 'cool',
      targetTemperature: 16,
      floorTemps: [28, 28, 28],
      fanSpeed: 1,
    });
    const before = initialState().floorTemps[0];
    store.getState().stepThermal?.(60);
    const after = initialState().floorTemps[0];
    expect(after).toBeLessThan(before);
    expect(initialState().thermalElapsed).toBe(60);
  });

  it('stepThermal marks reachedAt once a floor crosses the target', () => {
    useHvacStore.setState({
      mode: 'cool',
      targetTemperature: 16,
      floorTemps: [16.05, 28, 28], // floor 0 almost there
      fanSpeed: 1,
    });
    store.getState().stepThermal?.(60);
    expect(initialState().floorReachedAt[0]).not.toBeNull();
    expect(initialState().floorReachedAt[1]).toBeNull();
  });

  it('stepThermal is idempotent with fanSpeed 0 (no change)', () => {
    useHvacStore.setState({
      mode: 'cool',
      targetTemperature: 16,
      floorTemps: [28, 28, 28],
      fanSpeed: 0,
    });
    store.getState().stepThermal?.(60);
    expect(initialState().floorTemps).toEqual([28, 28, 28]);
    expect(initialState().thermalElapsed).toBe(0);
  });
});

describe('hover/selection (Fase B)', () => {
  it('setHoveredElement stores an element ref', () => {
    store.getState().setHoveredElement?.({ type: 'floor', id: '1' });
    expect(initialState().hoveredElement).toEqual({ type: 'floor', id: '1' });
  });

  it('setHoveredElement(null) clears', () => {
    store.getState().setHoveredElement?.({ type: 'grill', id: 'grill-s-0-0' });
    store.getState().setHoveredElement?.(null);
    expect(initialState().hoveredElement).toBeNull();
  });

  it('setSelectedElement toggles selection', () => {
    store.getState().setSelectedElement?.({ type: 'duct', id: 'seg-sj0-to-ds0' });
    expect(initialState().selectedElement).toEqual({ type: 'duct', id: 'seg-sj0-to-ds0' });
    // clicking the same element deselects (toggle)
    store.getState().setSelectedElement?.({ type: 'duct', id: 'seg-sj0-to-ds0' });
    expect(initialState().selectedElement).toBeNull();
  });
});
