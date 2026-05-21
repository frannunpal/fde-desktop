/**
 * computeBuildingFlyTarget unit tests
 *
 * Tests for the pure function that computes optimal fly-to camera target
 * for buildings. All tests are deterministic — no randomness involved.
 */
import { describe, it, expect } from 'vitest';
import { computeBuildingFlyTarget } from './computeBuildingFlyTarget';

describe('computeBuildingFlyTarget', () => {
  const defaultViewState = { bearing: 0 };

  it('returns correct centroid for a square polygon', () => {
    const result = computeBuildingFlyTarget(
      [
        [10, 20],
        [12, 20],
        [12, 22],
        [10, 22],
      ],
      10,
      defaultViewState,
    );
    expect(result.longitude).toBeCloseTo(11, 5);
    expect(result.latitude).toBeCloseTo(21, 5);
  });

  it('building pequeño → zoom alto', () => {
    const result = computeBuildingFlyTarget(
      [[0, 0]],
      5,
      defaultViewState,
    );
    // 17 - Math.log2(max(1, 5/20)) * 0.4 = 17 - (-2) * 0.4 = 17.8
    // Clamped to [15, 18] → 17.8
    expect(result.zoom).toBeCloseTo(17.8, 1);
  });

  it('building grande → zoom bajo', () => {
    const result = computeBuildingFlyTarget(
      [[0, 0]],
      200,
      defaultViewState,
    );
    // 17 - Math.log2(max(1, 200/20)) * 0.4 = 17 - 1.3288 = 15.67
    expect(result.zoom).toBeLessThan(16);
    expect(result.zoom).toBeGreaterThanOrEqual(15);
  });

  it('polígono de 1 punto → centroide es el punto mismo', () => {
    const result = computeBuildingFlyTarget(
      [[-3.7038, 40.4168]],
      10,
      defaultViewState,
    );
    expect(result.longitude).toBeCloseTo(-3.7038, 5);
    expect(result.latitude).toBeCloseTo(40.4168, 5);
  });

  it('coordinates vacío → fallback zoom por defecto (15)', () => {
    const result = computeBuildingFlyTarget([], 10, defaultViewState);
    expect(result.zoom).toBe(15);
    expect(result.longitude).toBe(0);
    expect(result.latitude).toBe(0);
  });

  it('preserva bearing del currentViewState', () => {
    const result = computeBuildingFlyTarget(
      [[10, 20]],
      10,
      { bearing: 45 },
    );
    expect(result.bearing).toBe(45);
  });

  it('clampa zoom máximo a 18', () => {
    // height=0.01 → Math.log2(0.01/20) ≈ -10.96 → zoom would be ~21.39
    const result = computeBuildingFlyTarget(
      [[0, 0]],
      0.01,
      defaultViewState,
    );
    expect(result.zoom).toBe(18);
  });

  it('clampa zoom mínimo a 15', () => {
    // height=10000 → Math.log2(10000/20) ≈ 8.97 → zoom would be ~13.41
    const result = computeBuildingFlyTarget(
      [[0, 0]],
      10000,
      defaultViewState,
    );
    expect(result.zoom).toBe(15);
  });

  it('pitch siempre es 60 (determinístico)', () => {
    const result = computeBuildingFlyTarget(
      [[10, 20]],
      10,
      defaultViewState,
    );
    expect(result.pitch).toBe(60);
  });
});
