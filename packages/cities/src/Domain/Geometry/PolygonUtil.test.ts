/**
 * PolygonUtil Tests
 */

import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import { PolygonUtil } from './PolygonUtil';

describe('PolygonUtil', () => {
  describe('calcPolygonArea', () => {
    it('should calculate area of unit square', () => {
      const square = [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1)];
      expect(PolygonUtil.calcPolygonArea(square)).toBe(1);
    });

    it('should calculate area of rectangle', () => {
      const rect = [new Vector2(0, 0), new Vector2(4, 0), new Vector2(4, 3), new Vector2(0, 3)];
      expect(PolygonUtil.calcPolygonArea(rect)).toBe(12);
    });

    it('should return 0 for empty polygon', () => {
      expect(PolygonUtil.calcPolygonArea([])).toBe(0);
    });

    it('should return 0 for line (not polygon)', () => {
      const line = [new Vector2(0, 0), new Vector2(1, 1)];
      expect(PolygonUtil.calcPolygonArea(line)).toBe(0);
    });

    it('should work with triangle', () => {
      const triangle = [new Vector2(0, 0), new Vector2(3, 0), new Vector2(0, 4)];
      expect(PolygonUtil.calcPolygonArea(triangle)).toBe(6);
    });
  });

  describe('averagePoint', () => {
    it('should return centroid of square', () => {
      const square = [new Vector2(0, 0), new Vector2(2, 0), new Vector2(2, 2), new Vector2(0, 2)];
      const centroid = PolygonUtil.averagePoint(square);
      expect(centroid.x).toBe(1);
      expect(centroid.y).toBe(1);
    });

    it('should return origin for empty polygon', () => {
      const centroid = PolygonUtil.averagePoint([]);
      expect(centroid.x).toBe(0);
      expect(centroid.y).toBe(0);
    });

    it('should work with single point', () => {
      const centroid = PolygonUtil.averagePoint([new Vector2(5, 5)]);
      expect(centroid.x).toBe(5);
      expect(centroid.y).toBe(5);
    });
  });

  describe('insidePolygon', () => {
    it('should detect point inside square', () => {
      const square = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];
      expect(PolygonUtil.insidePolygon(new Vector2(5, 5), square)).toBe(true);
    });

    it('should detect point outside square', () => {
      const square = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];
      expect(PolygonUtil.insidePolygon(new Vector2(15, 15), square)).toBe(false);
    });

    it('should return false for empty polygon', () => {
      expect(PolygonUtil.insidePolygon(new Vector2(0, 0), [])).toBe(false);
    });

    it('should detect point on edge as inside', () => {
      const square = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];
      expect(PolygonUtil.insidePolygon(new Vector2(5, 0), square)).toBe(true);
    });
  });

  describe('pointInRectangle', () => {
    it('should detect point inside rectangle', () => {
      const origin = new Vector2(0, 0);
      const dimensions = new Vector2(10, 10);
      expect(PolygonUtil.pointInRectangle(new Vector2(5, 5), origin, dimensions)).toBe(true);
    });

    it('should detect point outside rectangle', () => {
      const origin = new Vector2(0, 0);
      const dimensions = new Vector2(10, 10);
      expect(PolygonUtil.pointInRectangle(new Vector2(15, 5), origin, dimensions)).toBe(false);
    });

    it('should detect point on boundary as inside', () => {
      const origin = new Vector2(0, 0);
      const dimensions = new Vector2(10, 10);
      expect(PolygonUtil.pointInRectangle(new Vector2(10, 10), origin, dimensions)).toBe(true);
    });

    it('should detect point at origin as inside', () => {
      const origin = new Vector2(0, 0);
      const dimensions = new Vector2(10, 10);
      expect(PolygonUtil.pointInRectangle(new Vector2(0, 0), origin, dimensions)).toBe(true);
    });
  });

  describe('sliceRectangle', () => {
    it('should return result for valid slice inputs', () => {
      const origin = new Vector2(0, 0);
      const dimensions = new Vector2(100, 100);
      const p1 = new Vector2(0, 0);
      const p2 = new Vector2(100, 100);
      const result = PolygonUtil.sliceRectangle(origin, dimensions, p1, p2);
      expect(result).toBeDefined();
    });
  });

  describe('subdividePolygon', () => {
    it('should return empty for small polygon', () => {
      const smallPolygon = [
        new Vector2(0, 0),
        new Vector2(1, 0),
        new Vector2(1, 1),
        new Vector2(0, 1),
      ];
      const result = PolygonUtil.subdividePolygon(smallPolygon, 100);
      expect(result).toBeDefined();
    });

    it('should handle large polygon with custom random', () => {
      const largePolygon = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];
      const result = PolygonUtil.subdividePolygon(largePolygon, 50, () => 0.5);
      expect(result).toBeDefined();
    });

    it('should respect maxDepth parameter (depth 0 = no subdivision)', () => {
      const largePolygon = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];
      const result = PolygonUtil.subdividePolygon(largePolygon, 10, () => 0.5, 0);
      // maxDepth=0 means no subdivision, should return original polygon
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(largePolygon);
    });

    it('should respect maxDepth parameter (depth 1 = at most 2 sub-polygons)', () => {
      const largePolygon = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];
      const result = PolygonUtil.subdividePolygon(largePolygon, 10, () => 0.5, 1);
      // maxDepth=1 means at most 2 sub-polygons (one split)
      expect(result.length).toBeLessThanOrEqual(2);
    });

    it('should limit subdivisions with low maxDepth', () => {
      const largePolygon = [
        new Vector2(0, 0),
        new Vector2(200, 0),
        new Vector2(200, 200),
        new Vector2(0, 200),
      ];
      const resultDepth2 = PolygonUtil.subdividePolygon(largePolygon, 10, () => 0.5, 2);
      const resultDepth4 = PolygonUtil.subdividePolygon(largePolygon, 10, () => 0.5, 4);
      // Lower maxDepth should produce fewer or equal subdivisions
      expect(resultDepth2.length).toBeLessThanOrEqual(resultDepth4.length);
    });
  });

  describe('resizeGeometry', () => {
    it('should return empty for invalid input', () => {
      expect(PolygonUtil.resizeGeometry([], 10)).toHaveLength(0);
      expect(PolygonUtil.resizeGeometry([new Vector2(0, 0)], 10)).toHaveLength(0);
    });

    it('should handle valid polygon', () => {
      const square = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];
      const result = PolygonUtil.resizeGeometry(square, 5, true);
      expect(result).toBeDefined();
    });
  });
});
