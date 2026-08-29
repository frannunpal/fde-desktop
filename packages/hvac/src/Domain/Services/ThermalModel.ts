/**
 * ThermalModel — floor temperature propagation via Newton's law of cooling.
 *
 * Well-mixed room model (uniform temperature):
 *   dT/dt = (1/τ)·(T_supply − T)          τ = V_floor / Q_floor
 *   T(t)  = T_supply + (T₀ − T_supply)·e^(−t/τ)
 *
 * Q_floor is the AHU airflow RATE redistributed among floors by their OPEN
 * supply grills: closing a floor's grills diverts its share to the others.
 *
 * All functions operate in PHYSICAL seconds. The ETA is a closed-form
 * precomputed value (does NOT depend on the visual simSpeed scale) — the
 * theatre chooses how fast to *visualize* the change, not the physics.
 *
 * Pure domain service: no Three.js, no stores, fully unit-testable.
 */
import { clamp01 } from './math';

/** Target temperature split: above = heat, below = cool (Fran, 2026-08-26). */
export const TEMPERATURE_CUTOFF = 22;

/** AHU airflow rate default (m³/s) — the climatizador slider's initial value. */
export const DEFAULT_AIRFLOW_RATE = 1.0;
/** Slider bounds for the AHU airflow rate (m³/s). */
export const AIRFLOW_MIN = 0.1;
export const AIRFLOW_MAX = 2.5;
export const AIRFLOW_STEP = 0.05;

/** Tolerance for "reached" (half a degree). */
const REACHED_EPSILON = 0.1;

export interface FloorThermalState {
  /** Current floor temperature in °C. */
  temperature: number;
  /** Physical seconds accumulated inside this state (own clock). */
  elapsed: number;
  /** Physical seconds at which the floor first reached target (null = not yet). */
  reachedAt: number | null;
}

export interface ThermalParams {
  /** Temperature the AC generates (T_supply = targetTemperature). */
  targetTemperature: number;
  /** Initial ambient temperature for the floor (T₀). */
  ambientTemperature: number;
  /** Fan speed 0..1. */
  fanSpeed: number;
  /** Number of OPEN supply grills serving this floor. */
  openSupplyGrills: number;
  /** Floor volume in m³. */
  floorVolume: number;
  /** m³/s per open grill (legacy fallback when airFlowRate is unset). */
  grillFlow?: number;
  /**
   * AHU airflow rate in m³/s (the climatizador slider). When set, Q_floor =
   * airFlowRate · openSupplyGrills / totalOpenSupplyGrills — closing a
   * floor's grills redirects more airflow to the others.
   */
  airFlowRate?: number;
  /** Total open supply grills across ALL floors (for rate redistribution). */
  totalOpenSupplyGrills?: number;
}

/**
 * Ambient mirrors the target across the 22° cutoff: cooling from a hot house,
 * heating from a cold house.
 *   target 16 → ambient 28 (summer, house starts hot)
 *   target 28 → ambient 16 (winter, house starts cold)
 *   target 22 → ambient 22 (neutral)
 */
export function deriveAmbient(targetTemperature: number): number {
  return TEMPERATURE_CUTOFF + (TEMPERATURE_CUTOFF - targetTemperature);
}

/** Initial floor temperature = derived ambient for the chosen target. */
export function initialFloorTemperature(targetTemperature: number): number {
  return deriveAmbient(targetTemperature);
}

export function createFloorThermalState(targetTemperature: number): FloorThermalState {
  return {
    temperature: initialFloorTemperature(targetTemperature),
    elapsed: 0,
    reachedAt: null,
  };
}

/** Volume / airflow — physical seconds. ∞ when no airflow. */
export function computeTau(params: ThermalParams): number {
  // AHU airflow-rate mode: distribute the climatizador's rate across the
  // floors in proportion to their open grills. Closing a floor's grills
  // redirects its share (faster ETA on the remaining floors).
  if (params.airFlowRate !== undefined) {
    const total = params.totalOpenSupplyGrills ?? params.openSupplyGrills;
    if (params.airFlowRate <= 0 || total <= 0) return Infinity;
    const q =
      params.airFlowRate * (params.openSupplyGrills / total) * params.fanSpeed;
    if (q <= 0) return Infinity;
    return params.floorVolume / q;
  }

  // Legacy per-grill flow mode (GRILL_FLOW × open grills × fan).
  const q = params.fanSpeed * params.openSupplyGrills * (params.grillFlow ?? 0.15);
  if (q <= 0) return Infinity;
  return params.floorVolume / q;
}

/** Advance one floor state by dt physical seconds towards T_supply. */
export function stepFloorThermal(
  state: FloorThermalState,
  params: ThermalParams,
  dt: number,
): FloorThermalState {
  const tau = computeTau(params);
  if (!Number.isFinite(tau) || tau <= 0 || dt <= 0) {
    return { ...state };
  }

  const setpoint = params.targetTemperature;
  const t0 = state.temperature;
  const temperature = setpoint + (t0 - setpoint) * Math.exp(-dt / tau);
  const elapsed = state.elapsed + dt;

  let reachedAt = state.reachedAt;
  if (reachedAt === null && Math.abs(temperature - setpoint) <= REACHED_EPSILON) {
    // Report the first crossing moment as the (approximate) physical second.
    // Interpolate when dt steps over the band: t_cross = elapsed−dt + dt·segment
    const before = Math.abs(t0 - setpoint);
    const after = Math.abs(temperature - setpoint);
    const frac = before <= REACHED_EPSILON ? 0 : before / (before + after);
    reachedAt = elapsed - dt + dt * clamp01(1 - frac);
  }

  return { temperature, elapsed, reachedAt };
}

/** t = τ·ln(|ΔT|/ε) — closed form for the current warm-up/cool-down delta. */
export function computeEta(
  state: FloorThermalState,
  target: number,
  tau: number,
): number | null {
  if (!Number.isFinite(tau) || tau <= 0) return null; // no airflow → never
  const dT = state.temperature - target;
  if (Math.abs(dT) <= REACHED_EPSILON) return 0; // already there

  // The AC cannot push past the setpoint: cooling setup but floor already
  // colder (or heating setup but already hotter) → never converges.
  if ((target < TEMPERATURE_CUTOFF && dT < 0) || (target > TEMPERATURE_CUTOFF && dT > 0)) {
    return null;
  }

  return tau * Math.log(Math.abs(dT) / REACHED_EPSILON);
}