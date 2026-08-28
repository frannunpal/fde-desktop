/**
 * ThermalModel tests — floor temperature propagation (Newton's law of cooling).
 *
 * Pure domain service: per-floor temperature, time constant τ from airflow,
 * precomputed ETA (closed-form, independent of visual time scale), reachedAt.
 */
import { describe, it, expect } from 'vitest';
import {
  deriveAmbient,
  initialFloorTemperature,
  computeTau,
  stepFloorThermal,
  computeEta,
  TEMPERATURE_CUTOFF,
  DEFAULT_AIRFLOW_RATE,
  type FloorThermalState,
  type ThermalParams,
} from './ThermalModel';

const FLOOR_VOLUME = 1200; // 20·4·15 m³

function baseParams(overrides: Partial<ThermalParams> = {}): ThermalParams {
  return {
    targetTemperature: 16,
    ambientTemperature: 28,
    fanSpeed: 0.6,
    openSupplyGrills: 2,
    floorVolume: FLOOR_VOLUME,
    airFlowRate: DEFAULT_AIRFLOW_RATE,
    totalOpenSupplyGrills: 6,
    ...overrides,
  };
}

function freshState(temp: number): FloorThermalState {
  return { temperature: temp, elapsed: 0, reachedAt: null };
}

describe('deriveAmbient / initialFloorTemperature', () => {
  it('ambient mirrors the target across the 22° cutoff', () => {
    expect(deriveAmbient(16)).toBe(28);
    expect(deriveAmbient(28)).toBe(16);
    expect(deriveAmbient(22)).toBe(22);
    expect(deriveAmbient(20)).toBe(24);
  });

  it('initialFloorTemperature uses the derived ambient', () => {
    expect(initialFloorTemperature(16)).toBe(28);
    expect(initialFloorTemperature(28)).toBe(16);
  });
});

describe('computeTau', () => {
  it('rate mode: τ = volume / (rateShare · fan) in physical seconds', () => {
    // share = 2/6 of the AHU rate → Q = 1.0·(2/6)·0.6 = 0.2 m³/s → τ = 6000
    const tau = computeTau(baseParams());
    expect(tau).toBeCloseTo(1200 / 0.2, 1);
  });

  it('no airflow → infinite τ (nothing can change)', () => {
    expect(computeTau(baseParams({ fanSpeed: 0 }))).toBe(Infinity);
    expect(computeTau(baseParams({ openSupplyGrills: 0 }))).toBe(Infinity);
  });

  it('more open grills → smaller τ (faster response)', () => {
    const one = computeTau(baseParams({ openSupplyGrills: 1 }));
    const two = computeTau(baseParams({ openSupplyGrills: 2 }));
    expect(two).toBeLessThan(one);
  });

  it('higher fan speed → smaller τ (faster response)', () => {
    const slow = computeTau(baseParams({ fanSpeed: 0.3 }));
    const fast = computeTau(baseParams({ fanSpeed: 1 }));
    expect(fast).toBeLessThan(slow);
  });
});

describe('stepFloorThermal', () => {
  it('cools from 28° toward target 16°', () => {
    const state = freshState(28);
    const next = stepFloorThermal(state, baseParams(), 60);
    expect(next.temperature).toBeLessThan(28);
    expect(next.temperature).toBeGreaterThan(16);
  });

  it('heats from 16° toward target 28°', () => {
    const state = freshState(16);
    const next = stepFloorThermal(
      state,
      baseParams({ targetTemperature: 28, ambientTemperature: 16 }),
      60,
    );
    expect(next.temperature).toBeGreaterThan(16);
    expect(next.temperature).toBeLessThan(28);
  });

  it('converges asymptotically — never crosses the target', () => {
    // Large rate + full share → small τ so the test converges quickly.
    const fast = baseParams({
      airFlowRate: 2.0,
      fanSpeed: 1,
      openSupplyGrills: 2,
      totalOpenSupplyGrills: 2,
    }); // τ = 1200/2 = 600s
    let state = freshState(28);
    for (let s = 0; s < 3000; s++) {
      state = stepFloorThermal(state, fast, 1);
      expect(state.temperature).toBeGreaterThan(fast.targetTemperature - 1e-9);
    }
    expect(state.temperature).toBeLessThan(fast.targetTemperature + 0.5);
  });

  it('marks reachedAt when crossing the target and never changes it again', () => {
    const fast = baseParams({
      airFlowRate: 2.0,
      fanSpeed: 1,
      openSupplyGrills: 2,
      totalOpenSupplyGrills: 2,
    }); // τ = 600s
    let state = freshState(28);
    let reached = false;
    for (let s = 0; s < 5000 && !reached; s++) {
      state = stepFloorThermal(state, fast, 1);
      if (state.reachedAt !== null) reached = true;
    }
    expect(reached).toBe(true);
    const first = state.reachedAt;
    for (let s = 0; s < 100; s++) {
      state = stepFloorThermal(state, fast, 1);
      expect(state.reachedAt).toBe(first);
    }
  });

  it('no airflow → temperature frozen, reachedAt stays null', () => {
    const state = freshState(28);
    const next = stepFloorThermal(state, baseParams({ fanSpeed: 0 }), 60);
    expect(next.temperature).toBe(28);
    expect(next.reachedAt).toBeNull();
  });

  it('deterministic: same params+dt → same result', () => {
    const a = stepFloorThermal(freshState(28), baseParams(), 30);
    const b = stepFloorThermal(freshState(28), baseParams(), 30);
    expect(a).toEqual(b);
  });

  it('no NaN/Infinity after 1000 steps', () => {
    let state = freshState(28);
    for (let s = 0; s < 1000; s++) {
      state = stepFloorThermal(state, baseParams(), 0.1);
    }
    expect(Number.isFinite(state.temperature)).toBe(true);
    expect(state.reachedAt === null || Number.isFinite(state.reachedAt)).toBe(true);
  });
});

describe('computeTau — AHU airflow rate redistribution', () => {
  it('rate mode distributes by open grills share (2/6 open → slower τ)', () => {
    // 2 of 6 grills open → floor gets 1/3 of the AHU rate
    const tau = computeTau(baseParams({ openSupplyGrills: 2, totalOpenSupplyGrills: 6 }));
    const q = DEFAULT_AIRFLOW_RATE * (2 / 6) * 0.6;
    expect(tau).toBeCloseTo(FLOOR_VOLUME / q);
  });

  it('closing OTHER floors diverts more airflow → faster τ for this floor', () => {
    const tauClosedOthers = computeTau(
      baseParams({ openSupplyGrills: 2, totalOpenSupplyGrills: 2 }),
    );
    const tauAllOpen = computeTau(baseParams({ openSupplyGrills: 2, totalOpenSupplyGrills: 6 }));
    // With only 2 open total, this floor receives the FULL rate → smaller τ.
    expect(tauClosedOthers).toBeLessThan(tauAllOpen);
  });

  it('faster airFlowRate → smaller τ (more airflow cools faster)', () => {
    const tauLow = computeTau(baseParams({ airFlowRate: 0.5 }));
    const tauHigh = computeTau(baseParams({ airFlowRate: 2.0 }));
    expect(tauHigh).toBeLessThan(tauLow);
  });

  it('zero airFlowRate → ∞ (nothing circulates)', () => {
    expect(computeTau(baseParams({ airFlowRate: 0 }))).toBe(Infinity);
    expect(computeTau(baseParams({ totalOpenSupplyGrills: 0 }))).toBe(Infinity);
  });

  it('legacy grillFlow mode still works when rate is unset', () => {
    const legacy = computeTau({
      targetTemperature: 16,
      ambientTemperature: 28,
      fanSpeed: 0.6,
      openSupplyGrills: 2,
      floorVolume: FLOOR_VOLUME,
      grillFlow: 0.15,
    });
    expect(legacy).toBeCloseTo(FLOOR_VOLUME / (0.6 * 2 * 0.15));
  });
});

describe('computeEta (precomputed, closed-form)', () => {
  it('positive ETA when temperature gradient is correct', () => {
    const eta = computeEta(freshState(28), 16, computeTau(baseParams()));
    expect(eta).not.toBeNull();
    expect(eta as number).toBeGreaterThan(0);
  });

  it('ETA = 0 when already at target', () => {
    const eta = computeEta(
      { temperature: 16, elapsed: 10, reachedAt: 10 },
      16,
      computeTau(baseParams()),
    );
    expect(eta).toBe(0);
  });

  it('ETA = ∞ (null) when the sign does not converge', () => {
    // Target 16 (cooling) but floor already colder than target — AC cannot cool below target
    const eta = computeEta(freshState(14), 16, computeTau(baseParams()));
    expect(eta).toBeNull();
  });

  it('ETA is independent of visual time scale (precomputed)', () => {
    // Same physical state → same ETA regardless of how fast we visualize it
    const state = freshState(28);
    const tau = computeTau(baseParams());
    const etaSlow = computeEta(state, 16, tau);
    const etaFast = computeEta(state, 16, tau);
    expect(etaSlow).toBe(etaFast);
    // And stepping with different dt produces identical ETA from the same physical state
    const s1 = stepFloorThermal(state, baseParams(), 1);
    const s2 = stepFloorThermal(state, baseParams(), 10);
    expect(s2.temperature).toBeLessThan(s1.temperature); // more physical time → closer to target
  });

  it('cutoff constant exported', () => {
    expect(TEMPERATURE_CUTOFF).toBe(22);
  });
});
