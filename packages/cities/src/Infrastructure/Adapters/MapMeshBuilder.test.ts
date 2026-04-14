/**
 * MapMeshBuilder Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { MapMeshBuilder } from './MapMeshBuilder';

describe('MapMeshBuilder', () => {
  let builder: MapMeshBuilder;

  beforeEach(() => {
    builder = new MapMeshBuilder();
  });

  describe('buildRoadMesh', () => {
    it('should create geometry from single segment', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(20, 0)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should create geometry from multiple segments', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0)],
        [new Vector2(0, 10), new Vector2(10, 10)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should ignore segments with fewer than 2 points', () => {
      const segments = [
        [new Vector2(0, 0)], // Invalid - only 1 point
        [new Vector2(0, 10), new Vector2(10, 10)], // Valid
      ];

      const geometry = builder.buildRoadMesh(segments, 2);

      expect(geometry).toBeDefined();
      // Should have geometry from the valid segment only
      expect(geometry.attributes.position.count).toBeGreaterThan(0);
    });

    it('should handle empty segments array', () => {
      const geometry = builder.buildRoadMesh([], 2);

      expect(geometry).toBeDefined();
      // Empty geometry
      expect(geometry.attributes.position.count).toBe(0);
    });

    it('should use specified y elevation', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2, 0.05);
      const positions = geometry.attributes.position.array as Float32Array;

      // All Z values should be 0.05 (elevation — XY=map plane, Z=elevation)
      for (let i = 2; i < positions.length; i += 3) {
        expect(positions[i]).toBeCloseTo(0.05, 5);
      }
    });

    it('should not produce NaN vertices', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(20, 5)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2);
      const positions = geometry.attributes.position.array as Float32Array;

      for (let i = 0; i < positions.length; i++) {
        expect(Number.isNaN(positions[i])).toBe(false);
      }
    });

    it('should generate valid indices', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(20, 0)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2);

      if (geometry.index) {
        const indices = geometry.index.array as Uint32Array;
        const numVertices = geometry.attributes.position.count;

        for (let i = 0; i < indices.length; i++) {
          expect(indices[i]).toBeLessThan(numVertices);
        }
      }
    });
  });

  describe('buildPolygonMesh', () => {
    it('should create geometry from triangle', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(5, 10),
      ];

      const geometry = builder.buildPolygonMesh(polygon);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
      expect(geometry.attributes.position.count).toBeGreaterThan(0);
    });

    it('should create geometry from rectangle', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildPolygonMesh(polygon);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position.count).toBeGreaterThan(0);
    });

    it('should return empty geometry for < 3 points', () => {
      const invalidPolygon = [new Vector2(0, 0), new Vector2(10, 0)];

      const geometry = builder.buildPolygonMesh(invalidPolygon);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position.count).toBe(0);
    });

    it('should use provided y elevation', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(5, 10),
      ];

      const geometry = builder.buildPolygonMesh(polygon, 0.007);
      const positions = geometry.attributes.position.array as Float32Array;

      // Z values (at index 2, 5, 8, ...) should be 0.007 (elevation — XY=map plane, Z=elevation)
      for (let i = 2; i < positions.length; i += 3) {
        expect(positions[i]).toBeCloseTo(0.007, 5);
      }
    });

    it('should not produce NaN vertices', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildPolygonMesh(polygon, 0.5);
      const positions = geometry.attributes.position.array as Float32Array;

      for (let i = 0; i < positions.length; i++) {
        expect(Number.isNaN(positions[i])).toBe(false);
      }
    });

    it('should compute normals', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildPolygonMesh(polygon);

      expect(geometry.attributes.normal).toBeDefined();
    });
  });

  describe('buildRiverMesh', () => {
    it('should use y=0.008 elevation', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(100, 20),
        new Vector2(0, 20),
      ];

      const geometry = builder.buildRiverMesh(polygon);
      const positions = geometry.attributes.position.array as Float32Array;

      for (let i = 2; i < positions.length; i += 3) {
        expect(positions[i]).toBeCloseTo(0.008, 5);
      }
    });
  });

  describe('buildSeaMesh', () => {
    it('should use y=0.005 elevation', () => {
      const polygon = [
        new Vector2(0, 0),
        new Vector2(500, 0),
        new Vector2(500, 200),
        new Vector2(0, 200),
      ];

      const geometry = builder.buildSeaMesh(polygon);
      const positions = geometry.attributes.position.array as Float32Array;

      for (let i = 2; i < positions.length; i += 3) {
        expect(positions[i]).toBeCloseTo(0.005, 5);
      }
    });
  });

  describe('buildParksMeshes', () => {
    it('should return array of geometries', () => {
      const parks = [
        [new Vector2(0, 0), new Vector2(20, 0), new Vector2(20, 20), new Vector2(0, 20)],
        [new Vector2(50, 50), new Vector2(70, 50), new Vector2(70, 70), new Vector2(50, 70)],
      ];

      const geometries = builder.buildParksMeshes(parks);

      expect(geometries).toHaveLength(2);
      expect(geometries[0]).toBeDefined();
      expect(geometries[1]).toBeDefined();
    });

    it('should filter invalid parks', () => {
      const parks = [
        [new Vector2(0, 0), new Vector2(20, 0), new Vector2(20, 20), new Vector2(0, 20)], // Valid
        [new Vector2(0, 0), new Vector2(10, 0)], // Invalid - only 2 points
        [new Vector2(0, 0)], // Invalid - only 1 point
      ];

      const geometries = builder.buildParksMeshes(parks);

      expect(geometries).toHaveLength(1); // Only the valid one
    });

    it('should use y=0.003 elevation for all parks', () => {
      const parks = [
        [new Vector2(0, 0), new Vector2(20, 0), new Vector2(20, 20), new Vector2(0, 20)],
      ];

      const geometries = builder.buildParksMeshes(parks);
      const positions = geometries[0].attributes.position.array as Float32Array;

      for (let i = 2; i < positions.length; i += 3) {
        expect(positions[i]).toBeCloseTo(0.003, 5);
      }
    });

    it('should handle empty parks array', () => {
      const geometries = builder.buildParksMeshes([]);

      expect(geometries).toHaveLength(0);
    });
  });

  describe('geometry integrity', () => {
    it('should produce valid indices for road mesh', () => {
      const segments = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(20, 0), new Vector2(30, 0)],
      ];

      const geometry = builder.buildRoadMesh(segments, 2);

      if (geometry.index) {
        const indices = geometry.index.array as Uint32Array;
        const numVertices = geometry.attributes.position.count;

        for (let i = 0; i < indices.length; i++) {
          expect(indices[i]).toBeLessThan(numVertices);
        }
      }
    });
  });
});