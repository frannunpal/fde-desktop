/**
 * Tests for Worker serialization utilities
 */

import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import {
  vectorToPoint,
  pointToVector,
  vectorsToPoints,
  pointsToVectors,
  serializePaths,
  deserializePaths,
  serializePoints,
  deserializePoints,
  sanitizeGenerationParams,
} from './Serialization';

describe('Serialization', () => {
  describe('vectorToPoint / pointToVector', () => {
    it('converts Vector2 to Point2D and back', () => {
      const v = new Vector2(10.5, 20.3);
      const p = vectorToPoint(v);
      expect(p.x).toBe(10.5);
      expect(p.y).toBe(20.3);

      const v2 = pointToVector(p);
      expect(v2.x).toBe(10.5);
      expect(v2.y).toBe(20.3);
    });

    it('handles negative values', () => {
      const v = new Vector2(-5, -10);
      const p = vectorToPoint(v);
      const v2 = pointToVector(p);
      expect(v2.x).toBe(-5);
      expect(v2.y).toBe(-10);
    });

    it('handles zero values', () => {
      const v = new Vector2(0, 0);
      const p = vectorToPoint(v);
      expect(p.x).toBe(0);
      expect(p.y).toBe(0);
    });
  });

  describe('vectorsToPoints / pointsToVectors', () => {
    it('converts arrays of Vector2', () => {
      const vectors = [new Vector2(1, 2), new Vector2(3, 4), new Vector2(5, 6)];
      const points = vectorsToPoints(vectors);

      expect(points).toHaveLength(3);
      expect(points[0]).toEqual({ x: 1, y: 2 });
      expect(points[1]).toEqual({ x: 3, y: 4 });
      expect(points[2]).toEqual({ x: 5, y: 6 });

      const back = pointsToVectors(points);
      expect(back).toHaveLength(3);
      expect(back[0].x).toBe(1);
      expect(back[0].y).toBe(2);
    });

    it('handles empty array', () => {
      const points = vectorsToPoints([]);
      expect(points).toHaveLength(0);

      const vectors = pointsToVectors([]);
      expect(vectors).toHaveLength(0);
    });

    it('handles single element', () => {
      const vectors = [new Vector2(100, 200)];
      const points = vectorsToPoints(vectors);
      expect(points).toHaveLength(1);
      expect(points[0]).toEqual({ x: 100, y: 200 });
    });
  });

  describe('serializePaths / deserializePaths', () => {
    it('serializes and deserializes paths correctly', () => {
      const paths: Vector2[][] = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10)],
        [new Vector2(20, 20), new Vector2(30, 30)],
        [new Vector2(100, 100)],
      ];

      const serialized = serializePaths(paths);

      // Verify structure
      expect(serialized.lengths).toEqual([3, 2, 1]);
      expect(serialized.data.length).toBe((3 + 2 + 1) * 2); // 6 points * 2 coords
      expect(serialized.data.length).toBe(12);

      // Deserialize and verify
      const deserialized = deserializePaths(serialized);

      expect(deserialized).toHaveLength(3);
      expect(deserialized[0]).toHaveLength(3);
      expect(deserialized[1]).toHaveLength(2);
      expect(deserialized[2]).toHaveLength(1);

      // Check values
      expect(deserialized[0][0].x).toBe(0);
      expect(deserialized[0][0].y).toBe(0);
      expect(deserialized[0][2].x).toBe(10);
      expect(deserialized[0][2].y).toBe(10);

      expect(deserialized[1][0].x).toBe(20);
      expect(deserialized[1][0].y).toBe(20);
    });

    it('handles empty paths', () => {
      const paths: Vector2[][] = [];
      const serialized = serializePaths(paths);

      expect(serialized.lengths).toHaveLength(0);
      expect(serialized.data.length).toBe(0);

      const deserialized = deserializePaths(serialized);
      expect(deserialized).toHaveLength(0);
    });

    it('handles empty inner arrays', () => {
      const paths: Vector2[][] = [[], [new Vector2(1, 2)], []];
      const serialized = serializePaths(paths);

      expect(serialized.lengths).toEqual([0, 1, 0]);
      expect(serialized.data.length).toBe(2); // 1 point * 2 coords

      const deserialized = deserializePaths(serialized);
      expect(deserialized).toHaveLength(3);
      expect(deserialized[0]).toHaveLength(0);
      expect(deserialized[1]).toHaveLength(1);
      expect(deserialized[2]).toHaveLength(0);
    });

    it('handles floating point precision', () => {
      const paths: Vector2[][] = [
        [new Vector2(0.123456789, 0.987654321), new Vector2(-0.5, 0.000001)],
      ];

      const serialized = serializePaths(paths);
      const deserialized = deserializePaths(serialized);

      // Float64Array should preserve full precision
      expect(deserialized[0][0].x).toBeCloseTo(0.123456789, 15);
      expect(deserialized[0][0].y).toBeCloseTo(0.987654321, 15);
      expect(deserialized[0][1].x).toBe(-0.5);
      expect(deserialized[0][1].y).toBeCloseTo(0.000001, 15);
    });

    it('produces transferable ArrayBuffer', () => {
      const paths: Vector2[][] = [[new Vector2(1, 2)]];
      const serialized = serializePaths(paths);

      // data.buffer should be ArrayBuffer (transferable)
      expect(serialized.data.buffer).toBeInstanceOf(ArrayBuffer);
    });

    it('round-trip preserves data exactly', () => {
      // Generate random paths
      const paths: Vector2[][] = [];
      for (let i = 0; i < 10; i++) {
        const path: Vector2[] = [];
        const len = Math.floor(Math.random() * 20) + 1;
        for (let j = 0; j < len; j++) {
          path.push(new Vector2(Math.random() * 1000, Math.random() * 1000));
        }
        paths.push(path);
      }

      const serialized = serializePaths(paths);
      const deserialized = deserializePaths(serialized);

      expect(deserialized.length).toBe(paths.length);
      for (let i = 0; i < paths.length; i++) {
        expect(deserialized[i].length).toBe(paths[i].length);
        for (let j = 0; j < paths[i].length; j++) {
          expect(deserialized[i][j].x).toBeCloseTo(paths[i][j].x, 15);
          expect(deserialized[i][j].y).toBeCloseTo(paths[i][j].y, 15);
        }
      }
    });
  });

  describe('serializePoints / deserializePoints', () => {
    it('serializes single path correctly', () => {
      const points: Vector2[] = [
        new Vector2(0, 0),
        new Vector2(10, 10),
        new Vector2(20, 20),
      ];

      const serialized = serializePoints(points);
      expect(serialized.lengths).toEqual([3]);
      expect(serialized.data.length).toBe(6);

      const deserialized = deserializePoints(serialized);
      expect(deserialized).toHaveLength(3);
      expect(deserialized[0].x).toBe(0);
      expect(deserialized[2].x).toBe(20);
    });

    it('handles empty points', () => {
      const serialized = serializePoints([]);
      expect(serialized.lengths).toEqual([0]);
      expect(serialized.data.length).toBe(0);

      const deserialized = deserializePoints(serialized);
      expect(deserialized).toHaveLength(0);
    });
  });
});

describe('sanitizeGenerationParams', () => {
  it('should clamp dsep values to minimum 5', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      roads: {
        minor: { dsep: 1 }, // Too low
      },
    });

    expect(params.roads?.minor?.dsep).toBe(5);
  });

  it('should preserve valid dsep values', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      roads: {
        main: { dsep: 400 },
      },
    });

    expect(params.roads?.main?.dsep).toBe(400);
  });

  it('should ensure riverSize > riverBankSize', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      river: {
        enabled: true,
        bankSize: 10,
        size: 3, // Smaller than bankSize
      },
    });

    // size should be adjusted to be > bankSize
    expect(params.river?.size).toBeGreaterThan(params.river?.bankSize ?? 0);
  });

  it('should clamp shrinkSpacing to valid range', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      buildings: {
        shrinkSpacing: 50, // Too high
      },
    });

    expect(params.buildings?.shrinkSpacing).toBeLessThanOrEqual(20);
  });

  it('should clamp maxLength to minimum 5', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      buildings: {
        maxLength: 2, // Too low
      },
    });

    expect(params.buildings?.maxLength).toBeGreaterThanOrEqual(5);
  });

  it('should clamp minArea to minimum 5', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      buildings: {
        minArea: 1, // Too low
      },
    });

    expect(params.buildings?.minArea).toBeGreaterThanOrEqual(5);
  });

  it('should clamp width and height to safe range', () => {
    const params = sanitizeGenerationParams({
      seed: 'test',
      width: 50,  // Too small
      height: 5000, // Too large
    });

    expect(params.width).toBeGreaterThanOrEqual(100);
    expect(params.height).toBeLessThanOrEqual(2000);
  });

  it('should clamp chanceNoDivide to 0-1 range', () => {
    const params1 = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      buildings: {
        chanceNoDivide: -0.5,
      },
    });

    const params2 = sanitizeGenerationParams({
      seed: 'test',
      width: 500,
      height: 500,
      buildings: {
        chanceNoDivide: 1.5,
      },
    });

    expect(params1.buildings?.chanceNoDivide).toBe(0);
    expect(params2.buildings?.chanceNoDivide).toBe(1);
  });

  it('should preserve seed unchanged', () => {
    const params = sanitizeGenerationParams({
      seed: 'my-city-seed',
      width: 500,
      height: 500,
    });

    expect(params.seed).toBe('my-city-seed');
  });
});