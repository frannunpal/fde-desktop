/**
 * temperatureColor tests — ABSOLUTE temperature → RGB mapping.
 *
 * Fase C: no mode in the signature. Below 22° = cool hues (blue), above =
 * warm hues (red), neutral grey at the 22° cutoff.
 */
import { describe, it, expect } from 'vitest';
import {
  temperatureColor,
  temperatureReturnColor,
  TEMP_MIN,
  TEMP_MAX,
  TEMP_CUTOFF,
} from './temperatureColor';

describe('temperatureColor — absolute mapping (Fase C)', () => {
  it('16°C is blue-dominant (cold)', () => {
    const c = temperatureColor(16);
    expect(c[2]).toBeGreaterThan(c[0]); // b > r
    expect(c[2]).toBeGreaterThan(0.8);
  });

  it('28°C is red-dominant (hot)', () => {
    const c = temperatureColor(28);
    expect(c[0]).toBeGreaterThan(c[2]); // r > b
    expect(c[0]).toBeGreaterThan(0.8);
  });

  it('22°C cutoff is neutral grey (r ≈ g ≈ b)', () => {
    const c = temperatureColor(TEMP_CUTOFF);
    expect(Math.abs(c[0] - c[2])).toBeLessThan(0.15);
    expect(Math.abs(c[1] - c[2])).toBeLessThan(0.15);
  });

  it('blue channel decreases monotonically across the range', () => {
    let prev = temperatureColor(TEMP_MIN)[2];
    for (let t = TEMP_MIN + 1; t <= TEMP_MAX; t++) {
      const b = temperatureColor(t)[2];
      expect(b).toBeLessThanOrEqual(prev + 1e-9);
      prev = b;
    }
  });

  it('red channel increases monotonically across the range', () => {
    let prev = temperatureColor(TEMP_MIN)[0];
    for (let t = TEMP_MIN + 1; t <= TEMP_MAX; t++) {
      const r = temperatureColor(t)[0];
      expect(r).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = r;
    }
  });

  it('colors stay in [0,1] for the whole range', () => {
    for (let t = TEMP_MIN; t <= TEMP_MAX; t += 0.5) {
      const c = temperatureColor(t);
      for (const v of c) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('deterministic', () => {
    expect(temperatureColor(20)).toEqual(temperatureColor(20));
  });
});

describe('temperatureReturnColor', () => {
  it('muted version of the supply hue (dimmer)', () => {
    const supply = temperatureColor(16);
    const ret = temperatureReturnColor(16);
    expect(ret[0]).toBeLessThan(supply[0]);
    expect(ret[2]).toBeLessThanOrEqual(supply[2]);
  });

  it('stays in range', () => {
    for (let t = TEMP_MIN; t <= TEMP_MAX; t++) {
      const c = temperatureReturnColor(t);
      for (const v of c) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});
