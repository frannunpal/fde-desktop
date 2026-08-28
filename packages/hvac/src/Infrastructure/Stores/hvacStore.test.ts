/**
 * hvacStore tests — shared Zustand state between HVAC window and theatre panel.
 *
 * TDD: written before the store implementation.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { DUCT_NETWORK } from '../../Domain/Entities/DuctNetwork';
import { useHvacStore, DEFAULT_TEMPERATURE, MIN_TEMPERATURE, MAX_TEMPERATURE } from './hvacStore';
import { DEFAULT_AIRFLOW_RATE, AIRFLOW_MIN, AIRFLOW_MAX } from '../../Domain/Services/ThermalModel';

const initialState = () => useHvacStore.getState();

beforeEach(() => {
  useHvacStore.setState({
    mode: 'cool',
    targetTemperature: DEFAULT_TEMPERATURE,
    fanSpeed: 0.6,
    airFlowRate: DEFAULT_AIRFLOW_RATE,
    simSpeed: 1,
    grillOpen: Object.fromEntries(DUCT_NETWORK.supplyGrillIds.map(id => [id, true])),
    returnGrillOpen: Object.fromEntries(DUCT_NETWORK.returnGrillIds.map(id => [id, true])),
  });
});

describe('hvacStore defaults', () => {
  it('starts in cool mode', () => {
    expect(initialState().mode).toBe('cool');
  });

  it('has a default target temperature within range', () => {
    const t = initialState().targetTemperature;
    expect(t).toBeGreaterThanOrEqual(MIN_TEMPERATURE);
    expect(t).toBeLessThanOrEqual(MAX_TEMPERATURE);
  });

  it('has a default fan speed of 0.6', () => {
    expect(initialState().fanSpeed).toBe(0.6);
  });

  it('starts with all supply grills open', () => {
    const openCount = Object.values(initialState().grillOpen).filter(Boolean).length;
    expect(openCount).toBe(DUCT_NETWORK.supplyGrillIds.length);
  });

  it('starts with all return grills open', () => {
    const openCount = Object.values(initialState().returnGrillOpen).filter(Boolean).length;
    expect(openCount).toBe(DUCT_NETWORK.returnGrillIds.length);
  });

  it('starts with simSpeed 1x', () => {
    expect(initialState().simSpeed).toBe(1);
  });
});

describe('hvacStore actions', () => {
  it('setMode changes the mode', () => {
    useHvacStore.getState().setMode('heat');
    expect(initialState().mode).toBe('heat');
    useHvacStore.getState().setMode('cool');
    expect(initialState().mode).toBe('cool');
  });

  it('setTargetTemperature updates the temperature', () => {
    useHvacStore.getState().setTargetTemperature(22);
    expect(initialState().targetTemperature).toBe(22);
  });

  it('setTargetTemperature clamps below MIN', () => {
    useHvacStore.getState().setTargetTemperature(5);
    expect(initialState().targetTemperature).toBe(MIN_TEMPERATURE);
  });

  it('setTargetTemperature clamps above MAX', () => {
    useHvacStore.getState().setTargetTemperature(40);
    expect(initialState().targetTemperature).toBe(MAX_TEMPERATURE);
  });

  it('setFanSpeed updates and clamps to 0..1', () => {
    useHvacStore.getState().setFanSpeed(0.3);
    expect(initialState().fanSpeed).toBe(0.3);
    useHvacStore.getState().setFanSpeed(-1);
    expect(initialState().fanSpeed).toBe(0);
    useHvacStore.getState().setFanSpeed(2);
    expect(initialState().fanSpeed).toBe(1);
  });

  it('setAirFlowRate defaults, updates and clamps to slider bounds', () => {
    expect(initialState().airFlowRate).toBe(DEFAULT_AIRFLOW_RATE);
    useHvacStore.getState().setAirFlowRate(0.5);
    expect(initialState().airFlowRate).toBe(0.5);
    useHvacStore.getState().setAirFlowRate(10);
    expect(initialState().airFlowRate).toBe(AIRFLOW_MAX);
    useHvacStore.getState().setAirFlowRate(0);
    expect(initialState().airFlowRate).toBe(AIRFLOW_MIN);
  });

  it('toggleGrill closes an open grill', () => {
    useHvacStore.getState().toggleGrill('grill-s-0-0');
    expect(initialState().grillOpen['grill-s-0-0']).toBe(false);
  });

  it('toggleGrill reopens a closed grill', () => {
    useHvacStore.getState().toggleGrill('grill-s-0-0');
    useHvacStore.getState().toggleGrill('grill-s-0-0');
    expect(initialState().grillOpen['grill-s-0-0']).toBe(true);
  });

  it('toggleGrill only affects the target grill (idempotent per id)', () => {
    useHvacStore.getState().toggleGrill('grill-s-1-1');
    expect(initialState().grillOpen['grill-s-0-0']).toBe(true);
    expect(initialState().grillOpen['grill-s-1-1']).toBe(false);
  });

  it('setSimSpeed updates to available speeds', () => {
    useHvacStore.getState().setSimSpeed(2);
    expect(initialState().simSpeed).toBe(2);
    useHvacStore.getState().setSimSpeed(0.5);
    expect(initialState().simSpeed).toBe(0.5);
  });

  it('toggleReturnGrill closes and reopens a return grill', () => {
    useHvacStore.getState().toggleReturnGrill('grill-r-0-0');
    expect(initialState().returnGrillOpen['grill-r-0-0']).toBe(false);
    useHvacStore.getState().toggleReturnGrill('grill-r-0-0');
    expect(initialState().returnGrillOpen['grill-r-0-0']).toBe(true);
  });

  it('reset restores all defaults', () => {
    useHvacStore.getState().setMode('heat');
    useHvacStore.getState().setTargetTemperature(25);
    useHvacStore.getState().setFanSpeed(0);
    useHvacStore.getState().toggleGrill('grill-s-0-0');
    useHvacStore.getState().setSimSpeed(2);

    useHvacStore.getState().reset();

    const s = initialState();
    expect(s.mode).toBe('cool');
    expect(s.targetTemperature).toBe(DEFAULT_TEMPERATURE);
    expect(s.fanSpeed).toBe(0.6);
    expect(s.simSpeed).toBe(1);
    const openCount = Object.values(s.grillOpen).filter(Boolean).length;
    expect(openCount).toBe(DUCT_NETWORK.supplyGrillIds.length);
  });

  it('creates grillOpen state with every supply grill key', () => {
    const keys = Object.keys(initialState().grillOpen);
    for (const id of DUCT_NETWORK.supplyGrillIds) {
      expect(keys).toContain(id);
    }
  });
});
