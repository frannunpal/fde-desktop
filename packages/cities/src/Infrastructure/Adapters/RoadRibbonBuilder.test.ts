/**
 * RoadRibbonBuilder Tests
 *
 * Tests for road geometry construction with z-level management.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { RoadRibbonBuilder, buildRoadGeometries, DEFAULT_ROAD_WIDTHS } from './RoadRibbonBuilder';
import type { RoadType } from './RoadRibbonBuilder';
import { DEFAULT_Z_LEVELS } from '../../Shared/Constants/zLevels';

describe('RoadRibbonBuilder', () => {
  describe('DEFAULT_ROAD_WIDTHS', () => {
    it('should have widths for all road types', () => {
      expect(DEFAULT_ROAD_WIDTHS.main).toBeDefined();
      expect(DEFAULT_ROAD_WIDTHS.major).toBeDefined();
      expect(DEFAULT_ROAD_WIDTHS.minor).toBeDefined();
    });

    it('should have main roads wider than major roads', () => {
      expect(DEFAULT_ROAD_WIDTHS.main).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.major);
    });

    it('should have major roads wider than minor roads', () => {
      expect(DEFAULT_ROAD_WIDTHS.major).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.minor);
    });
  });

  describe('constructor', () => {
    it('should use default widths when not specified', () => {
      const builder = new RoadRibbonBuilder({ zLevels: DEFAULT_Z_LEVELS });
      expect(builder).toBeDefined();
    });

    it('should allow custom widths', () => {
      const builder = new RoadRibbonBuilder({
        zLevels: DEFAULT_Z_LEVELS,
        widths: { main: 20, major: 10 },
      });
      expect(builder).toBeDefined();
    });

    it('should use default base elevation of 0', () => {
      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      expect(builder).toBeDefined();
    });
  });

  describe('build', () => {
    it('should build geometries for all road types', () => {
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0)]],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [[new Vector2(0, 0), new Vector2(50, 50)]],
      };

      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      const result = builder.build(roads);

      expect(result.geometries.main.length).toBe(1);
      expect(result.geometries.major.length).toBe(1);
      expect(result.geometries.minor.length).toBe(1);
    });

    it('should return correct vertex count', () => {
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0), new Vector2(200, 0)]],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [],
      };

      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      const result = builder.build(roads);

      // main: 3 points * 2 vertices = 6
      // major: 2 points * 2 vertices = 4
      // minor: 0
      expect(result.totalVertices).toBe(10);
    });

    it('should return correct triangle count', () => {
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0), new Vector2(200, 0)]],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [],
      };

      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      const result = builder.build(roads);

      // main: 2 segments * 2 triangles = 4
      // major: 1 segment * 2 triangles = 2
      // minor: 0
      expect(result.totalTriangles).toBe(6);
    });

    it('should handle empty road arrays', () => {
      const roads = {
        main: [] as Vector2[][],
        major: [] as Vector2[][],
        minor: [] as Vector2[][],
      };

      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      const result = builder.build(roads);

      expect(result.geometries.main.length).toBe(0);
      expect(result.geometries.major.length).toBe(0);
      expect(result.geometries.minor.length).toBe(0);
      expect(result.totalVertices).toBe(0);
      expect(result.totalTriangles).toBe(0);
    });

    it('should apply correct z-levels for each road type', () => {
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0)]],
        major: [[new Vector2(0, 0), new Vector2(0, 100)]],
        minor: [[new Vector2(0, 0), new Vector2(50, 50)]],
      };

      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      const result = builder.build(roads);

      // Get Y values from each geometry (Y = elevation + zLevel)
      const mainY = result.geometries.main[0].attributes.position.array[1] as number;
      const majorY = result.geometries.major[0].attributes.position.array[1] as number;
      const minorY = result.geometries.minor[0].attributes.position.array[1] as number;

      // Z-levels should be in order: minor < major < main
      expect(minorY).toBeLessThan(majorY);
      expect(majorY).toBeLessThan(mainY);
    });
  });

  describe('static withDefaults', () => {
    it('should create builder with default configuration', () => {
      const builder = RoadRibbonBuilder.withDefaults(DEFAULT_Z_LEVELS);
      expect(builder).toBeInstanceOf(RoadRibbonBuilder);
    });
  });

  describe('static withCustomWidths', () => {
    it('should create builder with custom road widths', () => {
      const builder = RoadRibbonBuilder.withCustomWidths({ main: 15, minor: 3 }, DEFAULT_Z_LEVELS);
      expect(builder).toBeInstanceOf(RoadRibbonBuilder);

      // Build with custom widths to verify they're used
      const roads = {
        main: [[new Vector2(0, 0), new Vector2(100, 0)]],
        major: [] as Vector2[][],
        minor: [] as Vector2[][],
      };

      const result = builder.build(roads);
      expect(result.geometries.main.length).toBe(1);
    });
  });
});

describe('buildRoadGeometries helper', () => {
  it('should build geometries with default options', () => {
    const roads = {
      main: [[new Vector2(0, 0), new Vector2(100, 0)]],
      major: [[new Vector2(0, 0), new Vector2(0, 100)]],
      minor: [],
    };

    const result = buildRoadGeometries(roads, DEFAULT_Z_LEVELS);

    expect(result.geometries.main.length).toBe(1);
    expect(result.geometries.major.length).toBe(1);
    expect(result.geometries.minor.length).toBe(0);
  });

  it('should allow overriding base elevation', () => {
    const roads = {
      main: [[new Vector2(0, 0), new Vector2(100, 0)]],
      major: [] as Vector2[][],
      minor: [] as Vector2[][],
    };

    const baseElevation = 10;
    const result = buildRoadGeometries(roads, DEFAULT_Z_LEVELS, { baseElevation });

    // Y should be baseElevation + zLevel
    const y = result.geometries.main[0].attributes.position.array[1] as number;
    expect(y).toBeCloseTo(baseElevation + DEFAULT_Z_LEVELS.mainRoads, 5);
  });

  it('should allow overriding road widths', () => {
    const roads = {
      main: [[new Vector2(0, 0), new Vector2(100, 0)]],
      major: [] as Vector2[][],
      minor: [] as Vector2[][],
    };

    const customWidth = 20;
    const result = buildRoadGeometries(roads, DEFAULT_Z_LEVELS, {
      widths: { main: customWidth },
    });

    expect(result.geometries.main.length).toBe(1);
  });
});
