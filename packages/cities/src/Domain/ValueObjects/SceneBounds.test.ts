import { describe, it, expect } from 'vitest';
import { SceneBounds } from './SceneBounds';
import type { CanvasCoordinate } from '../../Shared/Types/scene3d';

describe('SceneBounds', () => {
  describe('fromCanvasDimensions', () => {
    it('should create bounds centered at origin', () => {
      const bounds = SceneBounds.fromCanvasDimensions(800, 600);

      // Canvas 800x600 centered at origin
      // X: -400 to +400
      // Z: -300 to +300 (height becomes depth)
      expect(bounds.minX).toBe(-400);
      expect(bounds.maxX).toBe(400);
      expect(bounds.minZ).toBe(-300);
      expect(bounds.maxZ).toBe(300);
    });

    it('should calculate size correctly', () => {
      const bounds = SceneBounds.fromCanvasDimensions(800, 600);

      expect(bounds.size.x).toBe(800);
      expect(bounds.size.z).toBe(600);
    });

    it('should have center at origin', () => {
      const bounds = SceneBounds.fromCanvasDimensions(800, 600);

      expect(bounds.center.x).toBe(0);
      expect(bounds.center.z).toBe(0);
    });
  });

  describe('fromCanvasPolygon', () => {
    it('should convert polygon bounds to world space', () => {
      const polygon: CanvasCoordinate[] = [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 200 },
        { x: 100, y: 200 },
      ];

      const bounds = SceneBounds.fromCanvasPolygon(polygon);

      // Canvas polygon: min(100,100) to max(200,200)
      // Center: (150, 150)
      // World: minX = 100 - 150 = -50, maxX = 200 - 150 = 50
      //        minZ = -(200 - 150) = -50, maxZ = -(100 - 150) = 50
      expect(bounds.minX).toBe(-50);
      expect(bounds.maxX).toBe(50);
      expect(bounds.minZ).toBe(-50);
      expect(bounds.maxZ).toBe(50);
    });

    it('should throw for empty polygon', () => {
      expect(() => SceneBounds.fromCanvasPolygon([])).toThrow(
        'Cannot create SceneBounds from empty polygon',
      );
    });
  });

  describe('fromWorldBounds', () => {
    it('should create bounds from explicit coordinates', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(bounds.minX).toBe(-100);
      expect(bounds.maxX).toBe(100);
      expect(bounds.minZ).toBe(-50);
      expect(bounds.maxZ).toBe(50);
    });
  });

  describe('center', () => {
    it('should return the center point', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(bounds.center.x).toBe(0);
      expect(bounds.center.z).toBe(0);
    });

    it('should return correct center for asymmetric bounds', () => {
      const bounds = SceneBounds.fromWorldBounds(0, 200, 0, 100);

      expect(bounds.center.x).toBe(100);
      expect(bounds.center.z).toBe(50);
    });
  });

  describe('maxDimension', () => {
    it('should return the larger dimension', () => {
      const bounds = SceneBounds.fromCanvasDimensions(800, 600);

      expect(bounds.maxDimension).toBe(800);
    });
  });

  describe('diagonal', () => {
    it('should calculate diagonal length', () => {
      const bounds = SceneBounds.fromCanvasDimensions(100, 100);

      // Diagonal of 100x100 square: sqrt(100² + 100²) ≈ 141.42
      expect(bounds.diagonal).toBeCloseTo(141.42, 1);
    });
  });

  describe('containsPoint', () => {
    it('should return true for points inside bounds', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(bounds.containsPoint(0, 0)).toBe(true);
      expect(bounds.containsPoint(50, 25)).toBe(true);
      expect(bounds.containsPoint(-50, -25)).toBe(true);
    });

    it('should return false for points outside bounds', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(bounds.containsPoint(150, 0)).toBe(false);
      expect(bounds.containsPoint(0, 100)).toBe(false);
    });

    it('should handle edge points (inclusive)', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(bounds.containsPoint(-100, -50)).toBe(true);
      expect(bounds.containsPoint(100, 50)).toBe(true);
    });
  });

  describe('toBox3Array', () => {
    it('should return array for Three.js Box3', () => {
      const bounds = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      // [minX, minY, minZ, maxX, maxY, maxZ]
      expect(bounds.toBox3Array()).toEqual([-100, 0, -50, 100, 0, 50]);
    });
  });

  describe('expand', () => {
    it('should expand bounds by margin', () => {
      const bounds = SceneBounds.fromWorldBounds(0, 100, 0, 50);
      const expanded = bounds.expand(10);

      expect(expanded.minX).toBe(-10);
      expect(expanded.maxX).toBe(110);
      expect(expanded.minZ).toBe(-10);
      expect(expanded.maxZ).toBe(60);
    });
  });

  describe('union', () => {
    it('should combine two bounds', () => {
      const a = SceneBounds.fromWorldBounds(0, 100, 0, 50);
      const b = SceneBounds.fromWorldBounds(50, 150, 25, 75);
      const combined = a.union(b);

      expect(combined.minX).toBe(0);
      expect(combined.maxX).toBe(150);
      expect(combined.minZ).toBe(0);
      expect(combined.maxZ).toBe(75);
    });
  });

  describe('equals', () => {
    it('should return true for equal bounds', () => {
      const a = SceneBounds.fromWorldBounds(-100, 100, -50, 50);
      const b = SceneBounds.fromWorldBounds(-100, 100, -50, 50);

      expect(a.equals(b)).toBe(true);
    });

    it('should return false for different bounds', () => {
      const a = SceneBounds.fromWorldBounds(-100, 100, -50, 50);
      const b = SceneBounds.fromWorldBounds(-99, 100, -50, 50);

      expect(a.equals(b)).toBe(false);
    });
  });
});
