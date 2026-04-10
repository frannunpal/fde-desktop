/**
 * Tests for GridStorage using d3-quadtree
 */

import { describe, it, expect, beforeEach } from 'bun:test';
import { Vector2 } from 'three';
import { GridStorage } from './GridStorage';

describe('GridStorage', () => {
  let storage: GridStorage;

  beforeEach(() => {
    storage = new GridStorage(
      new Vector2(100, 100),
      new Vector2(0, 0),
      10, // dsep
    );
  });

  describe('addSample', () => {
    it('adds a single point', () => {
      storage.addSample(new Vector2(50, 50));
      expect(storage.size()).toBe(1);
    });

    it('adds multiple points', () => {
      storage.addSample(new Vector2(10, 10));
      storage.addSample(new Vector2(20, 20));
      storage.addSample(new Vector2(30, 30));
      expect(storage.size()).toBe(3);
    });
  });

  describe('addPolyline', () => {
    it('adds all points from a line', () => {
      const line = [
        new Vector2(0, 0),
        new Vector2(10, 10),
        new Vector2(20, 20),
        new Vector2(30, 30),
      ];
      storage.addPolyline(line);
      expect(storage.size()).toBe(4);
    });

    it('handles empty line', () => {
      storage.addPolyline([]);
      expect(storage.size()).toBe(0);
    });
  });

  describe('isValidSample', () => {
    it('returns true for empty storage', () => {
      expect(storage.isValidSample(new Vector2(50, 50))).toBe(true);
    });

    it('returns false when point is too close', () => {
      storage.addSample(new Vector2(50, 50));

      // Point 5 units away (less than dsep=10)
      expect(storage.isValidSample(new Vector2(53, 50))).toBe(false);
    });

    it('returns true when point is far enough', () => {
      storage.addSample(new Vector2(50, 50));

      // Point 15 units away (more than dsep=10)
      expect(storage.isValidSample(new Vector2(65, 50))).toBe(true);
    });

    it('uses custom distance threshold', () => {
      storage.addSample(new Vector2(50, 50));

      // Point 4 units away from (50,50)
      // With threshold 16 (4^2), distance is equal to threshold, so valid
      expect(storage.isValidSample(new Vector2(54, 50), 16)).toBe(true); // exactly at threshold

      // With smaller threshold 9 (3^2), distance 4 > 3, so valid
      expect(storage.isValidSample(new Vector2(54, 50), 9)).toBe(true);

      // Point 3 units away, threshold 9 (3^2), exactly at threshold
      expect(storage.isValidSample(new Vector2(53, 50), 9)).toBe(true);

      // Point 2 units away, threshold 9 (3^2), too close
      expect(storage.isValidSample(new Vector2(52, 50), 9)).toBe(false);
    });
  });

  describe('getNearbyPoints', () => {
    it('returns empty array for empty storage', () => {
      const nearby = storage.getNearbyPoints(new Vector2(50, 50), 20);
      expect(nearby).toHaveLength(0);
    });

    it('finds points within radius', () => {
      storage.addSample(new Vector2(50, 50));
      storage.addSample(new Vector2(55, 55));
      storage.addSample(new Vector2(80, 80));

      const nearby = storage.getNearbyPoints(new Vector2(52, 52), 15);
      expect(nearby).toHaveLength(2);
    });

    it('excludes points outside radius', () => {
      storage.addSample(new Vector2(10, 10));
      storage.addSample(new Vector2(90, 90));

      const nearby = storage.getNearbyPoints(new Vector2(50, 50), 20);
      expect(nearby).toHaveLength(0);
    });
  });

  describe('findClosest', () => {
    it('returns null for empty storage', () => {
      expect(storage.findClosest(new Vector2(50, 50))).toBeNull();
    });

    it('finds the closest point', () => {
      storage.addSample(new Vector2(40, 40));
      storage.addSample(new Vector2(55, 55));
      storage.addSample(new Vector2(80, 80));

      const closest = storage.findClosest(new Vector2(50, 50));
      expect(closest).not.toBeNull();
      expect(closest!.x).toBe(55);
      expect(closest!.y).toBe(55);
    });

    it('respects radius limit', () => {
      storage.addSample(new Vector2(90, 90));

      // Within radius
      expect(storage.findClosest(new Vector2(91, 91), 5)).not.toBeNull();

      // Outside radius
      expect(storage.findClosest(new Vector2(80, 80), 5)).toBeNull();
    });
  });

  describe('reset', () => {
    it('clears all points', () => {
      storage.addSample(new Vector2(50, 50));
      storage.addSample(new Vector2(60, 60));
      expect(storage.size()).toBe(2);

      storage.reset();
      expect(storage.size()).toBe(0);
    });
  });

  describe('isInBounds', () => {
    it('returns true for points inside bounds', () => {
      expect(storage.isInBounds(new Vector2(0, 0))).toBe(true);
      expect(storage.isInBounds(new Vector2(50, 50))).toBe(true);
      expect(storage.isInBounds(new Vector2(100, 100))).toBe(true);
    });

    it('returns false for points outside bounds', () => {
      expect(storage.isInBounds(new Vector2(-1, 50))).toBe(false);
      expect(storage.isInBounds(new Vector2(50, 101))).toBe(false);
      expect(storage.isInBounds(new Vector2(150, 50))).toBe(false);
    });
  });

  describe('addAll', () => {
    it('combines two storages', () => {
      storage.addSample(new Vector2(20, 20));

      const other = new GridStorage(new Vector2(100, 100), new Vector2(0, 0), 10);
      other.addSample(new Vector2(50, 50));
      other.addSample(new Vector2(70, 70));

      storage.addAll(other);
      expect(storage.size()).toBe(3);
    });
  });
});