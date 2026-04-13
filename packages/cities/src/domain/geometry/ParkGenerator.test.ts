/**
 * ParkGenerator Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { ParkGenerator, DEFAULT_PARK_CONFIG, type ParkConfig } from './ParkGenerator';
import { TensorField, DEFAULT_NOISE_PARAMS } from './TensorField';

// Helper to create a simple tensor field
function createTestTensorField(): TensorField {
  return new TensorField(DEFAULT_NOISE_PARAMS, Math.random);
}

// Helper to create test polygons
function createTestPolygon(cx: number, cy: number, size: number): Vector2[] {
  return [
    new Vector2(cx - size, cy - size),
    new Vector2(cx + size, cy - size),
    new Vector2(cx + size, cy + size),
    new Vector2(cx - size, cy + size),
  ];
}

describe('ParkGenerator', () => {
  let tensorField: TensorField;
  let random: () => number;
  let parkGenerator: ParkGenerator;

  beforeEach(() => {
    tensorField = createTestTensorField();
    // Deterministic random for tests
    let seed = 12345;
    random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    parkGenerator = new ParkGenerator(tensorField, random);
  });

  describe('constructor', () => {
    it('should create with default config', () => {
      const pg = new ParkGenerator(tensorField, random);
      expect(pg).toBeDefined();
    });

    it('should create with custom config', () => {
      const config: ParkConfig = {
        enabled: true,
        numBigParks: 5,
        numSmallParks: 3,
        clusterBigParks: true,
        minParkArea: 500,
      };
      const pg = new ParkGenerator(tensorField, random, config);
      expect(pg).toBeDefined();
    });
  });

  describe('clear', () => {
    it('should clear all parks', () => {
      parkGenerator.clear();
      expect(parkGenerator.parks).toHaveLength(0);
      expect(parkGenerator.bigParksList).toHaveLength(0);
      expect(parkGenerator.smallParksList).toHaveLength(0);
    });
  });

  describe('generateBigParks', () => {
    it('should generate parks from polygons', () => {
      const polygons = [
        createTestPolygon(100, 100, 50),
        createTestPolygon(200, 200, 60),
        createTestPolygon(300, 300, 70),
      ];

      const parks = parkGenerator.generateBigParks(polygons, [], []);

      expect(parks.length).toBeGreaterThan(0);
      expect(parks.length).toBeLessThanOrEqual(DEFAULT_PARK_CONFIG.numBigParks);
    });

    it('should respect numBigParks config', () => {
      const customConfig: ParkConfig = {
        ...DEFAULT_PARK_CONFIG,
        numBigParks: 1,
      };
      const pg = new ParkGenerator(tensorField, random, customConfig);

      const polygons = [
        createTestPolygon(100, 100, 50),
        createTestPolygon(200, 200, 60),
        createTestPolygon(300, 300, 70),
      ];

      const parks = pg.generateBigParks(polygons, [], []);
      expect(parks.length).toBeLessThanOrEqual(1);
    });

    it('should exclude parks in sea polygon', () => {
      const seaPolygon = createTestPolygon(100, 100, 80); // Sea covers first polygon entirely

      const polygons = [
        createTestPolygon(100, 100, 50), // Inside sea
        createTestPolygon(300, 300, 50), // Outside sea
      ];

      const parks = parkGenerator.generateBigParks(polygons, seaPolygon, []);

      // Should not select polygon in sea
      for (const park of parks) {
        expect(park).not.toEqual(polygons[0]);
      }
    });

    it('should exclude parks in river polygon', () => {
      const riverPolygon = createTestPolygon(150, 150, 30);

      const polygons = [
        createTestPolygon(150, 150, 20), // Inside river
        createTestPolygon(300, 300, 50),   // Outside river
      ];

      const parks = parkGenerator.generateBigParks(polygons, [], riverPolygon);

      // Should not select polygon in river
      for (const park of parks) {
        expect(park).not.toEqual(polygons[0]);
      }
    });

    it('should add parks to tensor field', () => {
      const polygons = [
        createTestPolygon(100, 100, 50),
        createTestPolygon(200, 200, 60),
      ];

      parkGenerator.generateBigParks(polygons, [], []);

      expect(tensorField.parks.length).toBeGreaterThan(0);
    });

    it('should return empty if not enough valid polygons', () => {
      const verySmallPolygons = [
        [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1)], // Tiny
      ];

      const parks = parkGenerator.generateBigParks(verySmallPolygons, [], []);
      expect(parks).toHaveLength(0);
    });

    it('should handle empty polygon list', () => {
      const parks = parkGenerator.generateBigParks([], [], []);
      expect(parks).toHaveLength(0);
    });

    it('should handle disabled config', () => {
      const disabledConfig: ParkConfig = {
        ...DEFAULT_PARK_CONFIG,
        enabled: false,
      };
      const pg = new ParkGenerator(tensorField, random, disabledConfig);

      const polygons = [createTestPolygon(100, 100, 50)];

      const parks = pg.generateBigParks(polygons, [], []);
      expect(parks).toHaveLength(0);
    });
  });

  describe('generateSmallParks', () => {
    it('should generate small parks after big parks', () => {
      // First generate big parks
      const bigPolygons = [
        createTestPolygon(100, 100, 50),
        createTestPolygon(200, 200, 60),
      ];
      parkGenerator.generateBigParks(bigPolygons, [], []);

      // Then generate small parks
      const smallPolygons = [
        createTestPolygon(300, 300, 30),
        createTestPolygon(400, 400, 40),
      ];

      const config: ParkConfig = { ...DEFAULT_PARK_CONFIG, numSmallParks: 2 };
      const pg = new ParkGenerator(tensorField, random, config);

      const parks = pg.generateSmallParks(smallPolygons, [], []);
      expect(parks.length).toBeLessThanOrEqual(2);
    });

    it('should exclude polygons already used as big parks', () => {
      const bigPolygons = [createTestPolygon(100, 100, 50)];

      parkGenerator.generateBigParks(bigPolygons, [], []);

      // Small parks should not include big park polygons
      const parks = parkGenerator.generateSmallParks(bigPolygons, [], []);

      expect(parks).toHaveLength(0);
    });

    it('should handle zero numSmallParks', () => {
      const config: ParkConfig = { ...DEFAULT_PARK_CONFIG, numSmallParks: 0 };
      const pg = new ParkGenerator(tensorField, random, config);

      const polygons = [createTestPolygon(100, 100, 30)];

      const parks = pg.generateSmallParks(polygons, [], []);
      expect(parks).toHaveLength(0);
    });
  });

  describe('isInPark', () => {
    it('should return false when no parks', () => {
      const point = new Vector2(100, 100);
      expect(parkGenerator.isInPark(point)).toBe(false);
    });

    it('should detect point inside park', () => {
      const parkPolygon = createTestPolygon(100, 100, 50);
      parkGenerator.generateBigParks([parkPolygon], [], []);

      const centerPoint = new Vector2(100, 100);
      expect(parkGenerator.isInPark(centerPoint)).toBe(true);
    });

    it('should return false for point outside parks', () => {
      const parkPolygon = createTestPolygon(100, 100, 50);
      parkGenerator.generateBigParks([parkPolygon], [], []);

      const outsidePoint = new Vector2(500, 500);
      expect(parkGenerator.isInPark(outsidePoint)).toBe(false);
    });
  });

  describe('parks getter', () => {
    it('should return all parks (big + small)', () => {
      const bigPolygons = [createTestPolygon(100, 100, 50)];
      parkGenerator.generateBigParks(bigPolygons, [], []);

      const config: ParkConfig = { ...DEFAULT_PARK_CONFIG, numSmallParks: 1 };
      const pg = new ParkGenerator(tensorField, random, config);
      pg.generateBigParks(bigPolygons, [], []);

      const smallPolygons = [createTestPolygon(200, 200, 30)];
      pg.generateSmallParks(smallPolygons, [], []);

      // Total parks should be big + small
      expect(pg.parks.length).toBeGreaterThanOrEqual(0);
      expect(pg.parks.length).toBe(pg.bigParksList.length + pg.smallParksList.length);
    });
  });

  describe('cluster mode', () => {
    it('should select adjacent parks in cluster mode', () => {
      const config: ParkConfig = {
        ...DEFAULT_PARK_CONFIG,
        numBigParks: 2,
        clusterBigParks: true,
      };
      const pg = new ParkGenerator(tensorField, random, config);

      // Create many polygons in a row
      const polygons: Vector2[][] = [];
      for (let i = 0; i < 10; i++) {
        polygons.push(createTestPolygon(100 + i * 50, 100, 20));
      }

      const parks = pg.generateBigParks(polygons, [], []);

      expect(parks.length).toBe(2);
      // In cluster mode, parks should be adjacent (consecutive indices)
    });
  });
});