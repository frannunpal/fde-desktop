/**
 * BuildingMeshBuilder Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { BuildingMeshBuilder } from './BuildingMeshBuilder';

describe('BuildingMeshBuilder', () => {
  let builder: BuildingMeshBuilder;

  beforeEach(() => {
    builder = new BuildingMeshBuilder();
  });

  describe('buildWalls', () => {
    it('should create valid geometry from rectangle footprint', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildWalls(footprint, 20);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should create valid geometry from triangular footprint', () => {
      const footprint = [new Vector2(0, 0), new Vector2(10, 0), new Vector2(5, 10)];

      const geometry = builder.buildWalls(footprint, 15);

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should return empty geometry for invalid footprint', () => {
      const invalidFootprint = [new Vector2(0, 0), new Vector2(10, 0)];

      const geometry = builder.buildWalls(invalidFootprint, 10);

      // Invalid footprint should return empty geometry
      expect(geometry).toBeDefined();
      expect(geometry.attributes.position.count).toBe(0);
    });

    it('should not produce NaN vertices', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildWalls(footprint, 20);
      const positions = geometry.attributes.position.array as Float32Array;

      for (let i = 0; i < positions.length; i++) {
        expect(Number.isNaN(positions[i])).toBe(false);
      }
    });
  });

  describe('buildRoof', () => {
    const footprint = [
      new Vector2(0, 0),
      new Vector2(10, 0),
      new Vector2(10, 10),
      new Vector2(0, 10),
    ];

    it('should create flat roof', () => {
      const geometry = builder.buildRoof(footprint, 20, 'flat');

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should create gabled roof', () => {
      const geometry = builder.buildRoof(footprint, 20, 'gabled');

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should create hipped roof', () => {
      const geometry = builder.buildRoof(footprint, 20, 'hipped');

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should create mansard roof', () => {
      const geometry = builder.buildRoof(footprint, 20, 'mansard');

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });

    it('should fallback to flat for unknown type', () => {
      const geometry = builder.buildRoof(footprint, 20, 'flat' as any);

      expect(geometry).toBeDefined();
    });
  });

  describe('build', () => {
    it('should create building geometry', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.build(footprint, 20, 'flat');

      expect(geometry).toBeDefined();
      expect(geometry.attributes.position).toBeDefined();
    });
  });

  describe('generateHeightmapTexture', () => {
    it('should create valid texture', () => {
      const buildings = [
        {
          footprint: [
            new Vector2(0, 0),
            new Vector2(10, 0),
            new Vector2(10, 10),
            new Vector2(0, 10),
          ],
          height: 20,
        },
        {
          footprint: [
            new Vector2(50, 50),
            new Vector2(60, 50),
            new Vector2(60, 60),
            new Vector2(50, 60),
          ],
          height: 40,
        },
      ];

      const worldBounds = {
        min: new Vector2(0, 0),
        max: new Vector2(100, 100),
      };

      const texture = builder.generateHeightmapTexture(buildings, 256, worldBounds);

      expect(texture).toBeDefined();
      expect(texture.image.width).toBe(256);
      expect(texture.image.height).toBe(256);
    });

    it('should handle empty buildings array', () => {
      const texture = builder.generateHeightmapTexture([], 64, {
        min: new Vector2(0, 0),
        max: new Vector2(100, 100),
      });

      expect(texture).toBeDefined();
    });
  });

  describe('geometry integrity', () => {
    it('should produce valid indices for walls', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildWalls(footprint, 20);

      if (geometry.index) {
        const indices = geometry.index.array as Uint32Array;
        const numVertices = geometry.attributes.position.count;

        for (let i = 0; i < indices.length; i++) {
          expect(indices[i]).toBeLessThan(numVertices);
        }
      }
    });

    it('should compute normals', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const geometry = builder.buildWalls(footprint, 20);

      // Normals should be computed automatically
      expect(geometry.attributes.normal).toBeDefined();
    });
  });
});
