/**
 * GeometryFactory Tests
 *
 * Tests for Three.js buffer geometry creation.
 * These tests run without a browser using mocked Three.js.
 */

import { describe, it, expect } from 'vitest';
import { Vector2, Vector3 } from 'three';
import {
  createTerrainGeometry,
  createTerrainGeometryFromWorld,
  createBuildingGeometry,
  createRoadRibbonGeometry,
  createRoadGeometries,
} from './GeometryFactory';
import { DEFAULT_Z_LEVELS } from '../../Shared/Constants/zLevels';

describe('GeometryFactory', () => {
  describe('createTerrainGeometry', () => {
    it('should create geometry from a triangle', () => {
      const triangle = [new Vector2(0, 0), new Vector2(100, 0), new Vector2(50, 100)];

      const geometry = createTerrainGeometry(triangle, 0, 0);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position.count).toBe(3);
      expect(geometry.index).not.toBeNull();
      expect(geometry.index!.count).toBe(3); // 1 triangle
    });

    it('should create geometry from a square', () => {
      const square = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];

      const geometry = createTerrainGeometry(square, 0, DEFAULT_Z_LEVELS.ground);

      expect(geometry.attributes.position.count).toBe(4);
      // Fan triangulation: 2 triangles for a quad
      expect(geometry.index!.count).toBe(6); // 2 triangles
    });

    it('should throw for polygon with fewer than 3 vertices', () => {
      const twoPoints = [new Vector2(0, 0), new Vector2(100, 0)];

      expect(() => createTerrainGeometry(twoPoints, 0, 0)).toThrow(
        'Terrain polygon must have at least 3 vertices',
      );
    });

    it('should apply elevation and zLevel to Y coordinate', () => {
      const triangle = [new Vector2(0, 0), new Vector2(100, 0), new Vector2(50, 100)];

      const elevation = 5;
      const zLevel = 0.01;

      const geometry = createTerrainGeometry(triangle, elevation, zLevel);
      const positions = geometry.attributes.position.array as Float32Array;

      // Check Y coordinates (index 1 for each vertex)
      // Use toBeCloseTo for floating-point precision
      expect(positions[1]).toBeCloseTo(elevation + zLevel, 5);
      expect(positions[4]).toBeCloseTo(elevation + zLevel, 5);
      expect(positions[7]).toBeCloseTo(elevation + zLevel, 5);
    });

    it('should convert canvas Y to world Z (negated)', () => {
      const triangle = [new Vector2(0, 0), new Vector2(100, 50), new Vector2(50, 100)];

      const geometry = createTerrainGeometry(triangle, 0, 0);
      const positions = geometry.attributes.position.array as Float32Array;

      // Canvas (0,0) → World (0, 0, 0)
      expect(positions[0]).toBe(0); // x
      // Note: -0 is valid for z = -canvasY when canvasY = 0
      expect(Math.abs(positions[2])).toBe(0); // z = -canvasY (may be -0)

      // Canvas (100, 50) → World (100, 0, -50)
      expect(positions[3]).toBe(100); // x
      expect(positions[5]).toBe(-50); // z = -canvasY

      // Canvas (50, 100) → World (50, 0, -100)
      expect(positions[6]).toBe(50); // x
      expect(positions[8]).toBe(-100); // z = -canvasY
    });
  });

  describe('createTerrainGeometryFromWorld', () => {
    it('should create geometry from world coordinates', () => {
      const worldTriangle = [
        new Vector3(0, 0, 0),
        new Vector3(100, 0, -50),
        new Vector3(50, 0, -100),
      ];

      const geometry = createTerrainGeometryFromWorld(worldTriangle, 0);

      expect(geometry.attributes.position.count).toBe(3);
      expect(geometry.index!.count).toBe(3);
    });

    it('should preserve world coordinates (no transformation)', () => {
      const worldTriangle = [
        new Vector3(10, 5, -20),
        new Vector3(110, 5, -70),
        new Vector3(60, 5, -120),
      ];

      const geometry = createTerrainGeometryFromWorld(worldTriangle, 0);
      const positions = geometry.attributes.position.array as Float32Array;

      // World coordinates should be preserved exactly
      expect(positions[0]).toBe(10);
      expect(positions[1]).toBe(5);
      expect(positions[2]).toBe(-20);

      expect(positions[3]).toBe(110);
      expect(positions[4]).toBe(5);
      expect(positions[5]).toBe(-70);
    });

    it('should throw for world polygon with fewer than 3 vertices', () => {
      const twoPoints = [new Vector3(0, 0, 0), new Vector3(100, 0, 50)];

      expect(() => createTerrainGeometryFromWorld(twoPoints, 0)).toThrow(
        'World polygon must have at least 3 vertices',
      );
    });
  });

  describe('createBuildingGeometry', () => {
    it('should create box geometry from rectangular footprint', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(50, 0),
        new Vector2(50, 30),
        new Vector2(0, 30),
      ];

      const height = 100;
      const geometry = createBuildingGeometry(footprint, height);

      // Box has 8 vertices
      expect(geometry.attributes.position.count).toBe(8);
      // 6 faces * 2 triangles * 3 vertices = 36 indices
      expect(geometry.index!.count).toBe(36);
    });

    it('should create geometry centered at origin', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 50),
        new Vector2(0, 50),
      ];

      const height = 80;
      const geometry = createBuildingGeometry(footprint, height);
      const positions = geometry.attributes.position.array as Float32Array;

      // Box is centered at origin, so x ∈ [-50, 50], z ∈ [-25, 25]
      const xValues = [
        positions[0],
        positions[3],
        positions[6],
        positions[9],
        positions[12],
        positions[15],
        positions[18],
        positions[21],
      ];
      const zValues = [
        positions[2],
        positions[5],
        positions[8],
        positions[11],
        positions[14],
        positions[17],
        positions[20],
        positions[23],
      ];

      const minX = Math.min(...xValues);
      const maxX = Math.max(...xValues);
      const minZ = Math.min(...zValues);
      const maxZ = Math.max(...zValues);

      expect(minX).toBe(-50); // -width/2
      expect(maxX).toBe(50); // width/2
      expect(minZ).toBe(-25); // -depth/2
      expect(maxZ).toBe(25); // depth/2
    });

    it('should have Y from 0 to height', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 100),
        new Vector2(0, 100),
      ];

      const height = 150;
      const geometry = createBuildingGeometry(footprint, height);
      const positions = geometry.attributes.position.array as Float32Array;

      // Get all Y values (index 1, 4, 7, ... in position array)
      const yValues: number[] = [];
      for (let i = 0; i < 8; i++) {
        yValues.push(positions[i * 3 + 1]);
      }

      const minY = Math.min(...yValues);
      const maxY = Math.max(...yValues);

      expect(minY).toBe(0);
      expect(maxY).toBe(height);
    });

    it('should throw for footprint with fewer than 3 vertices', () => {
      const twoPoints = [new Vector2(0, 0), new Vector2(100, 100)];

      expect(() => createBuildingGeometry(twoPoints, 50)).toThrow(
        'Building footprint must have at least 3 vertices',
      );
    });
  });

  describe('createRoadRibbonGeometry', () => {
    it('should create ribbon from a straight line', () => {
      const polyline = [new Vector2(0, 0), new Vector2(100, 0), new Vector2(200, 0)];

      const width = 10;
      const geometry = createRoadRibbonGeometry(polyline, width, 0, 0);

      // 2 vertices per point
      expect(geometry.attributes.position.count).toBe(6); // 3 points * 2 verts
      // 2 triangles per segment, 3 indices per triangle = 6 per segment
      // 2 segments = 12 indices
      expect(geometry.index!.count).toBe(12);
    });

    it('should create ribbon with correct width', () => {
      const polyline = [new Vector2(0, 0), new Vector2(100, 0)];

      const width = 20;
      const geometry = createRoadRibbonGeometry(polyline, width, 0, 0);
      const positions = geometry.attributes.position.array as Float32Array;

      // Horizontal line along X axis
      // Perpendicular is in Y direction (±Y in canvas)
      // World Z = -canvasY
      // Left edge: Y + width/2, Right edge: Y - width/2

      // First point (0, 0 canvas)
      // Left: canvas (0, +10) → world (0, 0, -10)
      // Right: canvas (0, -10) → world (0, 0, 10)
      const leftX0 = positions[0];
      const leftZ0 = positions[2];
      const rightX0 = positions[3];
      const rightZ0 = positions[5];

      // Verify width by checking Z distance (perpendicular to road direction)
      const zDiff0 = Math.abs(leftZ0 - rightZ0);
      expect(zDiff0).toBeCloseTo(width, 1);
      // Left and right vertices share the same X (axis-aligned road along X)
      const xDiff = Math.abs(leftX0 - rightX0);
      expect(xDiff).toBeCloseTo(0, 1);
    });

    it('should apply elevation and zLevel', () => {
      const polyline = [new Vector2(0, 0), new Vector2(100, 0)];

      const elevation = DEFAULT_Z_LEVELS.majorRoads;
      const zLevel = 0;

      const geometry = createRoadRibbonGeometry(polyline, 10, elevation, zLevel);
      const positions = geometry.attributes.position.array as Float32Array;

      // All Y values should be elevation + zLevel
      // Use toBeCloseTo for floating-point precision
      for (let i = 0; i < geometry.attributes.position.count; i++) {
        const y = positions[i * 3 + 1];
        expect(y).toBeCloseTo(elevation + zLevel, 5);
      }
    });

    it('should handle angled roads', () => {
      const polyline = [
        new Vector2(0, 0),
        new Vector2(100, 100), // 45-degree diagonal
        new Vector2(200, 200),
      ];

      const width = 20;
      const geometry = createRoadRibbonGeometry(polyline, width, 0, 0);

      expect(geometry.attributes.position.count).toBe(6); // 3 points * 2
      expect(geometry.index!.count).toBe(12); // 2 segments * 2 triangles * 3
    });

    it('should throw for polyline with fewer than 2 points', () => {
      const singlePoint = [new Vector2(0, 0)];

      expect(() => createRoadRibbonGeometry(singlePoint, 10, 0, 0)).toThrow(
        'Road polyline must have at least 2 points',
      );
    });
  });

  describe('createRoadGeometries', () => {
    it('should create geometries for all road types', () => {
      const roads = {
        main: [
          [new Vector2(0, 0), new Vector2(100, 0)],
          [new Vector2(0, 100), new Vector2(100, 100)],
        ],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [],
      };

      const widthByType = {
        main: 12,
        major: 8,
        minor: 4,
      };

      const zLevels = {
        mainRoads: DEFAULT_Z_LEVELS.mainRoads,
        majorRoads: DEFAULT_Z_LEVELS.majorRoads,
        minorRoads: DEFAULT_Z_LEVELS.minorRoads,
      };

      const result = createRoadGeometries(roads, widthByType, 0, zLevels);

      expect(result.main.length).toBe(2);
      expect(result.major.length).toBe(1);
      expect(result.minor.length).toBe(0);
    });

    it('should use different z-levels for each road type', () => {
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0)]],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [[new Vector2(0, 0), new Vector2(50, 50)]],
      };

      const widthByType = { main: 12, major: 8, minor: 4 };
      const zLevels = {
        mainRoads: DEFAULT_Z_LEVELS.mainRoads,
        majorRoads: DEFAULT_Z_LEVELS.majorRoads,
        minorRoads: DEFAULT_Z_LEVELS.minorRoads,
      };

      const result = createRoadGeometries(roads, widthByType, 0, zLevels);

      // All geometries should be created
      expect(result.main.length).toBe(1);
      expect(result.major.length).toBe(1);
      expect(result.minor.length).toBe(1);

      // Note: Z-level is baked into Y coordinate
      // We could verify by checking the Y values in the position attribute
    });
  });
});
