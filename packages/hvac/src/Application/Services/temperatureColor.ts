/**
 * temperatureColor — map a target/air temperature (°C) to an RGB color.
 *
 * ABSOLUTE mapping (Fase C): no mode in the signature. The 22° cutoff is the
 * neutral point — below it colors lean blue (cold), above they lean red
 * (hot), producing a continuous 16→28 gradient.
 *
 * Pure helper, unit-testable without Three.js.
 */

export type RGB = readonly [number, number, number];

export const TEMP_MIN = 16;
export const TEMP_MAX = 28;
/** Neutral point: 22°C → grey (Fran, 2026-08-26). */
export const TEMP_CUTOFF = 22;

/** 16°C → deep blue. */
const COLD: RGB = [0.05, 0.3, 1.0];
/** 22°C → neutral grey. */
const NEUTRAL: RGB = [0.38, 0.39, 0.42];
/** 28°C → intense red. */
const HOT: RGB = [1.0, 0.15, 0.05];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function piecewise(from: RGB, mid: RGB, to: RGB, t: number): RGB {
  if (t <= 0.5) {
    const k = t / 0.5;
    return [lerp(from[0], mid[0], k), lerp(from[1], mid[1], k), lerp(from[2], mid[2], k)];
  }
  const k = (t - 0.5) / 0.5;
  return [lerp(mid[0], to[0], k), lerp(mid[1], to[1], k), lerp(mid[2], to[2], k)];
}

/** Absolute temperature → supply-air color. No mode: cutoff decides hue. */
export function temperatureColor(targetTemperature: number): RGB {
  const t = Math.min(
    Math.max((targetTemperature - TEMP_MIN) / (TEMP_MAX - TEMP_MIN), 0),
    1,
  );
  return piecewise(COLD, NEUTRAL, HOT, t);
}

/** Return-side color: same hue family but muted (dimmer) to read as recirculated air. */
export function temperatureReturnColor(targetTemperature: number): RGB {
  const c = temperatureColor(targetTemperature);
  return [c[0] * 0.72, c[1] * 0.72, c[2] * 0.85];
}