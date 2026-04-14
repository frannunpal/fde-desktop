/**
 * Map Generator Worker Tests
 *
 * Tests the worker serialization and API structure.
 * Note: The actual worker execution happens in a separate thread,
 * so these tests focus on the worker interface and serialization.
 */

import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import {
  serializePaths,
  deserializePaths,
  serializePoints,
  deserializePoints,
  type SerializedGenerationResult,
  type ShapeData,
} from '../../Domain/ValueObjects/Serialization';

describe('Worker serialization format', () => {
  describe('ShapeData structure', () => {
    it('should create valid ShapeData from paths', () => {
      const paths: Vector2[][] = [
        [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10)],
        [new Vector2(20, 20), new Vector2(30, 30)],
      ];

      const shapeData: ShapeData = serializePaths(paths);

      // ShapeData should have data (Float64Array) and lengths (number[])
      expect(shapeData.data).toBeInstanceOf(Float64Array);
      expect(Array.isArray(shapeData.lengths)).toBe(true);
      expect(shapeData.lengths).toEqual([3, 2]);
    });

    it('should preserve total point count in ShapeData', () => {
      const paths: Vector2[][] = [
        [new Vector2(0, 0)],
        [new Vector2(1, 1), new Vector2(2, 2)],
        [new Vector2(3, 3), new Vector2(4, 4), new Vector2(5, 5)],
      ];

      const shapeData = serializePaths(paths);
      const totalPoints = shapeData.lengths.reduce((sum, len) => sum + len, 0);
      const expectedCoords = totalPoints * 2;

      expect(shapeData.data.length).toBe(expectedCoords);
    });
  });

  describe('SerializedGenerationResult structure', () => {
    it('should define correct structure for roads', () => {
      // Create mock serialized result
      const result: SerializedGenerationResult = {
        map2D: {
          roads: {
            main: serializePaths([[new Vector2(0, 0)]]),
            major: serializePaths([[new Vector2(10, 10)]]),
            minor: serializePaths([]),
          },
          coastline: serializePaths([]),
          seaPolygon: serializePaths([]),
          riverPolygon: serializePaths([]),
          parks: serializePaths([]),
        },
        buildings: [],
      };

      expect(result.map2D.roads.main).toBeDefined();
      expect(result.map2D.roads.major).toBeDefined();
      expect(result.map2D.roads.minor).toBeDefined();
      expect(result.map2D.coastline).toBeDefined();
      expect(result.buildings).toBeInstanceOf(Array);
    });

    it('should define correct structure for buildings', () => {
      const mockBuilding = {
        id: 'building-0',
        footprint: serializePaths([[
          new Vector2(0, 0),
          new Vector2(10, 0),
          new Vector2(10, 10),
          new Vector2(0, 10),
        ]]),
        height: 50,
        roofType: 'flat',
        attributes: {
          residents: 100,
          manager: 'John Doe',
          ipAddress: '10.0.0.1',
          securityLevel: 'medium',
          buildingCode: 'RES-001',
          neighborhoodId: 'downtown',
        },
      };

      const result: SerializedGenerationResult = {
        map2D: {
          roads: {
            main: serializePaths([]),
            major: serializePaths([]),
            minor: serializePaths([]),
          },
          coastline: serializePaths([]),
          seaPolygon: serializePaths([]),
          riverPolygon: serializePaths([]),
          parks: serializePaths([]),
        },
        buildings: [mockBuilding],
      };

      expect(result.buildings[0].id).toBe('building-0');
      expect(result.buildings[0].height).toBe(50);
      expect(result.buildings[0].roofType).toBe('flat');
      expect(result.buildings[0].attributes.securityLevel).toBe('medium');
    });
  });

  describe('End-to-end serialization round-trip', () => {
    it('should handle realistic city data', () => {
      // Simulate a small city with roads and buildings
      const mainRoad = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(200, 0),
      ];

      const majorRoad = [
        new Vector2(100, 0),
        new Vector2(100, 50),
        new Vector2(100, 100),
      ];

      const minorRoads: Vector2[][] = [
        [
          new Vector2(50, 0),
          new Vector2(50, 20),
        ],
        [
          new Vector2(150, 0),
          new Vector2(150, 20),
        ],
      ];

      const buildingFootprint = [
        new Vector2(55, 5),
        new Vector2(65, 5),
        new Vector2(65, 15),
        new Vector2(55, 15),
      ];

      // Serialize all data
      const serialized: SerializedGenerationResult = {
        map2D: {
          roads: {
            main: serializePaths([mainRoad]),
            major: serializePaths([majorRoad]),
            minor: serializePaths(minorRoads),
          },
          coastline: serializePaths([]),
          seaPolygon: serializePaths([]),
          riverPolygon: serializePaths([]),
          parks: serializePaths([]),
        },
        buildings: [
          {
            id: 'building-0',
            footprint: serializePaths([buildingFootprint]),
            height: 30,
            roofType: 'gabled',
            attributes: {
              residents: 50,
              manager: 'Jane Smith',
              ipAddress: '10.1.2.3',
              securityLevel: 'low',
              buildingCode: 'RES-002',
              neighborhoodId: 'residential',
            },
          },
        ],
      };

      // Deserialize and verify
      const roads = {
        main: deserializePaths(serialized.map2D.roads.main),
        major: deserializePaths(serialized.map2D.roads.major),
        minor: deserializePaths(serialized.map2D.roads.minor),
      };

      expect(roads.main[0]).toHaveLength(3);
      expect(roads.main[0][0].x).toBe(0);
      expect(roads.main[0][2].x).toBe(200);

      expect(roads.major[0]).toHaveLength(3);
      expect(roads.major[0][1].y).toBe(50);

      expect(roads.minor).toHaveLength(2);
      expect(roads.minor[0]).toHaveLength(2);
      expect(roads.minor[1]).toHaveLength(2);

      // Buildings
      const buildingFootprintDeser = deserializePaths(serialized.buildings[0].footprint)[0];
      expect(buildingFootprintDeser).toHaveLength(4);
      expect(buildingFootprintDeser[0].x).toBe(55);
      expect(buildingFootprintDeser[2].y).toBe(15);
    });

    it('should handle empty city (no roads, no buildings)', () => {
      const result: SerializedGenerationResult = {
        map2D: {
          roads: {
            main: serializePaths([]),
            major: serializePaths([]),
            minor: serializePaths([]),
          },
          coastline: serializePaths([]),
          seaPolygon: serializePaths([]),
          riverPolygon: serializePaths([]),
          parks: serializePaths([]),
        },
        buildings: [],
      };

      const roads = {
        main: deserializePaths(result.map2D.roads.main),
        major: deserializePaths(result.map2D.roads.major),
        minor: deserializePaths(result.map2D.roads.minor),
      };

      expect(roads.main).toHaveLength(0);
      expect(roads.major).toHaveLength(0);
      expect(roads.minor).toHaveLength(0);
      expect(result.buildings).toHaveLength(0);
    });

    it('should handle coastlines and rivers', () => {
      const coastline = [
        new Vector2(0, 0),
        new Vector2(100, 0),
        new Vector2(200, 50),
        new Vector2(300, 100),
      ];

      const river = [
        new Vector2(50, 0),
        new Vector2(50, 100),
      ];

      const result: SerializedGenerationResult = {
        map2D: {
          roads: {
            main: serializePaths([]),
            major: serializePaths([]),
            minor: serializePaths([]),
          },
          coastline: serializePaths([coastline]),
          seaPolygon: serializePaths([]),
          riverPolygon: serializePaths([river]),
          parks: serializePaths([]),
        },
        buildings: [],
      };

      const coastDeser = deserializePaths(result.map2D.coastline)[0];
      const riverDeser = deserializePaths(result.map2D.riverPolygon)[0];

      expect(coastDeser).toHaveLength(4);
      expect(coastDeser[3].x).toBe(300);
      expect(riverDeser).toHaveLength(2);
      expect(riverDeser[1].y).toBe(100);
    });
  });

  describe('Performance characteristics', () => {
    it('should efficiently serialize large datasets', () => {
      // Generate a large city with many roads
      const numRoads = 100;
      const pointsPerRoad = 50;

      const roads: Vector2[][] = [];
      for (let i = 0; i < numRoads; i++) {
        const road: Vector2[] = [];
        for (let j = 0; j < pointsPerRoad; j++) {
          road.push(new Vector2(j * 10, i * 10));
        }
        roads.push(road);
      }

      // Time the serialization
      const start = performance.now();
      const serialized = serializePaths(roads);
      const serializeTime = performance.now() - start;

      // Time the deserialization
      const start2 = performance.now();
      const deserialized = deserializePaths(serialized);
      const deserializeTime = performance.now() - start2;

      // Verify correctness
      expect(deserialized.length).toBe(numRoads);
      expect(deserialized[0].length).toBe(pointsPerRoad);

      // Performance should be reasonable (not a strict test, just informational)
      // Serializing 5000 points (100 roads * 50 points) should be fast
      expect(serializeTime).toBeLessThan(100); // ms
      expect(deserializeTime).toBeLessThan(100); // ms

      // console.log for visibility in test output
      // console.log(`Serialize: ${serializeTime.toFixed(2)}ms, Deserialize: ${deserializeTime.toFixed(2)}ms for ${numRoads * pointsPerRoad} points`);
    });

    it('should have minimal memory overhead for serialized data', () => {
      const points: Vector2[] = [];
      for (let i = 0; i < 1000; i++) {
        points.push(new Vector2(i, i * 2));
      }

      const serialized = serializePaths([points]);

      // Float64Array should be exactly 2 numbers per point
      const expectedSize = points.length * 2;
      expect(serialized.data.length).toBe(expectedSize);

      // Lengths array should have exactly one entry (one path)
      expect(serialized.lengths.length).toBe(1);
      expect(serialized.lengths[0]).toBe(points.length);
    });
  });
});

describe('Worker API types', () => {
  it('should define WorkerGenerationParams correctly', async () => {
    const { toWorkerParams } = await import('../../Domain/ValueObjects/Serialization');

    const params = {
      seed: 'test-city',
      width: 800,
      height: 600,
      tensorFields: [
        {
          type: 'grid' as const,
          centre: { x: 400, y: 300 },
          size: 200,
          decay: -10,
          theta: 0.5,
        },
      ],
      coastline: {
        enabled: true,
        noise: { enabled: true, size: 200, angle: 30 },
      },
      river: {
        enabled: false,
        noise: { enabled: true, size: 100, angle: 45 },
        bankSize: 10,
        size: 5,
      },
    };

    const workerParams = toWorkerParams(params);

    // Should preserve primitives
    expect(workerParams.seed).toBe('test-city');
    expect(workerParams.width).toBe(800);
    expect(workerParams.height).toBe(600);

    // Should have correct structure
    expect(workerParams.tensorFields).toBeDefined();
    expect(workerParams.tensorFields?.[0].centre).toEqual({ x: 400, y: 300 });
  });

  it('should handle optional params', async () => {
    const { toWorkerParams } = await import('../../Domain/ValueObjects/Serialization');

    const minimalParams = {
      seed: 'minimal',
      width: 100,
      height: 100,
    };

    const workerParams = toWorkerParams(minimalParams);

    expect(workerParams.seed).toBe('minimal');
    expect(workerParams.width).toBe(100);
    expect(workerParams.height).toBe(100);
    // Optional fields should be undefined
    expect(workerParams.tensorFields).toBeUndefined();
    expect(workerParams.coastline).toBeUndefined();
  });
});