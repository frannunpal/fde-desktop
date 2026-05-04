import { describe, it, expect } from 'vitest';
import { WorldCoordinate, canvasPolygonToWorld } from './WorldCoordinate';
import type { CanvasCoordinate } from '../../Shared/Types/scene3d';

describe('WorldCoordinate', () => {
  describe('from', () => {
    it('should create coordinate from raw values', () => {
      const coord = WorldCoordinate.from(10, 5, -20);
      expect(coord.x).toBe(10);
      expect(coord.y).toBe(5);
      expect(coord.z).toBe(-20);
    });
  });

  describe('fromArray', () => {
    it('should create coordinate from array', () => {
      const coord = WorldCoordinate.fromArray([10, 5, -20]);
      expect(coord.x).toBe(10);
      expect(coord.y).toBe(5);
      expect(coord.z).toBe(-20);
    });
  });

  describe('toArray', () => {
    it('should convert to array', () => {
      const coord = WorldCoordinate.from(10, 5, -20);
      expect(coord.toArray()).toEqual([10, 5, -20]);
    });
  });

  describe('toVector3', () => {
    it('should convert to Vector3-like object', () => {
      const coord = WorldCoordinate.from(10, 5, -20);
      expect(coord.toVector3()).toEqual({ x: 10, y: 5, z: -20 });
    });
  });

  describe('withElevation', () => {
    it('should create new coordinate with different elevation', () => {
      const coord = WorldCoordinate.from(10, 5, -20);
      const newCoord = coord.withElevation(15);
      expect(newCoord.x).toBe(10);
      expect(newCoord.y).toBe(15);
      expect(newCoord.z).toBe(-20);
      // Original should be unchanged (immutable)
      expect(coord.y).toBe(5);
    });
  });

  describe('distanceHorizontal', () => {
    it('should calculate 2D distance ignoring elevation', () => {
      const a = WorldCoordinate.from(0, 0, 0);
      const b = WorldCoordinate.from(3, 100, 4); // elevation ignored
      expect(a.distanceHorizontal(b)).toBe(5); // sqrt(3² + 4²) = 5
    });
  });

  describe('distance3D', () => {
    it('should calculate 3D distance including elevation', () => {
      const a = WorldCoordinate.from(0, 0, 0);
      const b = WorldCoordinate.from(3, 4, 0);
      expect(a.distance3D(b)).toBe(5); // sqrt(3² + 4² + 0²) = 5
    });

    it('should calculate full 3D distance', () => {
      const a = WorldCoordinate.from(0, 0, 0);
      const b = WorldCoordinate.from(1, 2, 2);
      expect(a.distance3D(b)).toBe(3); // sqrt(1² + 2² + 2²) = 3
    });
  });

  describe('equals', () => {
    it('should return true for equal coordinates', () => {
      const a = WorldCoordinate.from(10, 5, -20);
      const b = WorldCoordinate.from(10, 5, -20);
      expect(a.equals(b)).toBe(true);
    });

    it('should return false for different coordinates', () => {
      const a = WorldCoordinate.from(10, 5, -20);
      const b = WorldCoordinate.from(10, 5, -21);
      expect(a.equals(b)).toBe(false);
    });
  });
});

describe('canvasPolygonToWorld', () => {
  it('should transform polygon from canvas to world space', () => {
    const canvasPolygon: CanvasCoordinate[] = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 150, y: 200 },
    ];
    const centerX = 150;
    const centerY = 150;
    const elevation = 0;

    const worldPolygon = canvasPolygonToWorld(canvasPolygon, centerX, centerY, elevation);

    expect(worldPolygon).toHaveLength(3);

    // First point: -(100 - 150) = 50 (flipped), -(100 - 150) = 50
    expect(worldPolygon[0].x).toBe(50);
    expect(worldPolygon[0].y).toBe(0);
    expect(worldPolygon[0].z).toBe(50);

    // Second point: -(200 - 150) = -50 (flipped), -(100 - 150) = 50
    expect(worldPolygon[1].x).toBe(-50);
    expect(worldPolygon[1].y).toBe(0);
    expect(worldPolygon[1].z).toBe(50);

    // Third point: -(150 - 150) = 0, -(200 - 150) = -50
    expect(Math.abs(worldPolygon[2].x)).toBe(0);
    expect(worldPolygon[2].y).toBe(0);
    expect(worldPolygon[2].z).toBe(-50);
  });

  it('should apply elevation correctly', () => {
    const canvasPolygon: CanvasCoordinate[] = [{ x: 0, y: 0 }];
    const worldPolygon = canvasPolygonToWorld(canvasPolygon, 0, 0, 10);

    expect(worldPolygon[0].y).toBe(10);
  });
});
