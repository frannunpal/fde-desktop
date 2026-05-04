/**
 * RoadRibbonBuilder - Advanced road geometry construction
 *
 * Builds road geometries with intelligent z-level management and
 * road-specific optimizations. Uses GeometryFactory internally.
 *
 * @see PLAN-3D-Refinado.md - FASE 2: Infrastructure
 */

import { BufferGeometry, Vector2 } from 'three';
import { createRoadRibbonGeometry } from './GeometryFactory';
import type { ZLevels } from '../../Shared/Constants/zLevels';

/**
 * Road type classification
 */
export type RoadType = 'main' | 'major' | 'minor';

/**
 * Default road widths in world units (meters)
 */
export const DEFAULT_ROAD_WIDTHS: Record<RoadType, number> = {
  main: 12, // Main roads: 4 lanes
  major: 8, // Major roads: 2 lanes
  minor: 4, // Minor roads: 1-2 lanes
};

/**
 * Road ribbon configuration
 */
export interface RoadRibbonConfig {
  /** Widths for each road type */
  widths?: Partial<Record<RoadType, number>>;
  /** Z-levels for road layering */
  zLevels: ZLevels;
  /** Base elevation (usually 0 for ground) */
  baseElevation?: number;
}

/**
 * Road ribbon result with metadata
 */
export interface RoadRibbonResult {
  /** Created geometries by road type */
  geometries: {
    main: BufferGeometry[];
    major: BufferGeometry[];
    minor: BufferGeometry[];
  };
  /** Total vertex count (for performance tracking) */
  totalVertices: number;
  /** Total triangle count */
  totalTriangles: number;
}

/**
 * RoadRibbonBuilder - Constructs road network geometries
 *
 * This class encapsulates road-specific logic:
 * - Z-level management (layering roads above ground)
 * - Width configuration by road type
 * - Geometry caching/memoization
 * - Performance statistics
 */
export class RoadRibbonBuilder {
  private widths: Record<RoadType, number>;
  private zLevels: ZLevels;
  private baseElevation: number;

  constructor(config: RoadRibbonConfig) {
    this.widths = { ...DEFAULT_ROAD_WIDTHS, ...config.widths };
    this.zLevels = config.zLevels;
    this.baseElevation = config.baseElevation ?? 0;
  }

  /**
   * Build road geometries from road polylines
   *
   * @param roads - Road polylines grouped by type
   * @returns Road ribbon result with geometries and statistics
   */
  build(roads: { main: Vector2[][]; major: Vector2[][]; minor: Vector2[][] }): RoadRibbonResult {
    const mainGeoms = this.buildRoadType(roads.main, 'main');
    const majorGeoms = this.buildRoadType(roads.major, 'major');
    const minorGeoms = this.buildRoadType(roads.minor, 'minor');

    const totalVertices = this.sumVertices([...mainGeoms, ...majorGeoms, ...minorGeoms]);
    const totalTriangles = this.sumTriangles([...mainGeoms, ...majorGeoms, ...minorGeoms]);

    return {
      geometries: {
        main: mainGeoms,
        major: majorGeoms,
        minor: minorGeoms,
      },
      totalVertices,
      totalTriangles,
    };
  }

  /**
   * Build geometries for a single road type
   */
  private buildRoadType(polylines: Vector2[][], type: RoadType): BufferGeometry[] {
    const width = this.widths[type];
    const zLevel = this.getZLevel(type);

    return polylines.map(polyline =>
      createRoadRibbonGeometry(polyline, width, this.baseElevation, zLevel),
    );
  }

  /**
   * Get z-level for road type
   */
  private getZLevel(type: RoadType): number {
    switch (type) {
      case 'main':
        return this.zLevels.mainRoads;
      case 'major':
        return this.zLevels.majorRoads;
      case 'minor':
        return this.zLevels.minorRoads;
    }
  }

  /**
   * Calculate total vertex count across geometries
   */
  private sumVertices(geometries: BufferGeometry[]): number {
    return geometries.reduce((sum, geom) => {
      const count = geom.attributes.position?.count ?? 0;
      return sum + count;
    }, 0);
  }

  /**
   * Calculate total triangle count across geometries
   */
  private sumTriangles(geometries: BufferGeometry[]): number {
    return geometries.reduce((sum, geom) => {
      const indexCount = geom.index?.count ?? 0;
      return sum + Math.floor(indexCount / 3);
    }, 0);
  }

  /**
   * Create a builder with default configuration
   */
  static withDefaults(zLevels: ZLevels): RoadRibbonBuilder {
    return new RoadRibbonBuilder({
      zLevels,
      baseElevation: 0,
    });
  }

  /**
   * Create a builder with custom road widths
   */
  static withCustomWidths(
    widths: Partial<Record<RoadType, number>>,
    zLevels: ZLevels,
  ): RoadRibbonBuilder {
    return new RoadRibbonBuilder({
      widths,
      zLevels,
    });
  }
}

/**
 * Helper function to create road geometries quickly
 *
 * For simple use cases, use this. For advanced configuration,
 * use RoadRibbonBuilder directly.
 */
export function buildRoadGeometries(
  roads: {
    main: Vector2[][];
    major: Vector2[][];
    minor: Vector2[][];
  },
  zLevels: ZLevels,
  options?: {
    widths?: Partial<Record<RoadType, number>>;
    baseElevation?: number;
  },
): RoadRibbonResult {
  const builder = new RoadRibbonBuilder({
    widths: options?.widths,
    zLevels,
    baseElevation: options?.baseElevation,
  });
  return builder.build(roads);
}
