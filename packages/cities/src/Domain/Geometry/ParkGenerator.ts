/**
 * ParkGenerator - Generates parks within city blocks
 *
 * Parks are areas where:
 * - Roads have different orientation (park noise)
 * - Buildings are not generated
 * - Visual representation shows green areas
 *
 * Big Parks: Generated before minor roads (larger areas)
 * Small Parks: Generated after minor roads (smaller areas)
 *
 * @see MapGenerator/src/ts/ui/main_gui.ts - addParks()
 */

import { Vector2 } from 'three';
import type { TensorField } from './TensorField';
import { PolygonUtil } from './PolygonUtil';

/**
 * Park generation parameters
 */
export interface ParkConfig {
  /** Enable park generation */
  enabled: boolean;
  /** Number of big parks (before minor roads) */
  numBigParks: number;
  /** Number of small parks (after minor roads) */
  numSmallParks: number;
  /** Cluster adjacent big parks into one */
  clusterBigParks: boolean;
  /** Minimum area for a park */
  minParkArea: number;
}

/**
 * Default park configuration
 */
export const DEFAULT_PARK_CONFIG: ParkConfig = {
  enabled: true,
  numBigParks: 2,
  numSmallParks: 0,
  clusterBigParks: false,
  minParkArea: 100,
};

/**
 * Park generator for green spaces
 */
export class ParkGenerator {
  private bigParks: Vector2[][] = [];
  private smallParks: Vector2[][] = [];

  private tensorField: TensorField;
  private random: () => number;
  private config: ParkConfig;
  constructor(
    tensorField: TensorField,
    random: () => number,
    config: ParkConfig = DEFAULT_PARK_CONFIG,
  ) {
    this.tensorField = tensorField;
    this.random = random;
    this.config = config;
  }

  /**
   * Get all parks (big + small)
   */
  get parks(): Vector2[][] {
    return [...this.bigParks, ...this.smallParks];
  }

  /**
   * Get big parks only
   */
  get bigParksList(): Vector2[][] {
    return this.bigParks;
  }

  /**
   * Get small parks only
   */
  get smallParksList(): Vector2[][] {
    return this.smallParks;
  }

  /**
   * Clear all parks
   */
  clear(): void {
    this.bigParks = [];
    this.smallParks = [];
    this.tensorField.parks = [];
  }

  /**
   * Generate big parks from road polygons
   * Called BEFORE minor roads are generated
   *
   * @param polygons - Road polygons from main/major roads
   * @param seaPolygon - Sea boundary to exclude
   * @param riverPolygon - River boundary to exclude
   */
  generateBigParks(
    polygons: Vector2[][],
    seaPolygon: Vector2[],
    riverPolygon: Vector2[],
  ): Vector2[][] {
    if (!this.config.enabled || this.config.numBigParks <= 0) {
      return [];
    }

    // Filter valid polygons (not in sea/river, above minimum area)
    const validPolygons = polygons.filter(poly => {
      if (poly.length < 3) return false;

      // Check area
      const area = this.calculatePolygonArea(poly);
      if (area < this.config.minParkArea) return false;

      // Check not in sea
      if (seaPolygon.length > 0) {
        const center = this.getPolygonCenter(poly);
        if (PolygonUtil.insidePolygon(center, seaPolygon)) {
          return false;
        }
      }

      // Check not in river
      if (riverPolygon.length > 0) {
        const center = this.getPolygonCenter(poly);
        if (PolygonUtil.insidePolygon(center, riverPolygon)) {
          return false;
        }
      }

      return true;
    });

    if (validPolygons.length === 0) {
      return [];
    }

    // Select parks
    if (this.config.clusterBigParks && validPolygons.length > this.config.numBigParks) {
      // Cluster mode: select adjacent polygons
      const startIndex = Math.floor(
        this.random() * (validPolygons.length - this.config.numBigParks),
      );
      this.bigParks = validPolygons.slice(startIndex, startIndex + this.config.numBigParks);
    } else {
      // Random selection mode
      this.bigParks = [];
      const shuffled = this.shuffleArray([...validPolygons]);
      for (let i = 0; i < Math.min(this.config.numBigParks, shuffled.length); i++) {
        this.bigParks.push(shuffled[i]);
      }
    }

    // Add to tensor field
    this.tensorField.parks = [...this.bigParks];

    return this.bigParks;
  }

  /**
   * Generate small parks from road polygons
   * Called AFTER minor roads are generated
   *
   * @param polygons - Road polygons from all roads
   * @param seaPolygon - Sea boundary to exclude
   * @param riverPolygon - River boundary to exclude
   */
  generateSmallParks(
    polygons: Vector2[][],
    seaPolygon: Vector2[],
    riverPolygon: Vector2[],
  ): Vector2[][] {
    if (!this.config.enabled || this.config.numSmallParks <= 0) {
      return [];
    }

    // Filter valid polygons (smaller areas for small parks)
    const validPolygons = polygons.filter(poly => {
      if (poly.length < 3) return false;

      // Check not already a big park
      const center = this.getPolygonCenter(poly);
      for (const bigPark of this.bigParks) {
        if (PolygonUtil.insidePolygon(center, bigPark)) {
          return false;
        }
      }

      // Check not in sea
      if (seaPolygon.length > 0) {
        if (PolygonUtil.insidePolygon(center, seaPolygon)) {
          return false;
        }
      }

      // Check not in river
      if (riverPolygon.length > 0) {
        if (PolygonUtil.insidePolygon(center, riverPolygon)) {
          return false;
        }
      }

      return true;
    });

    if (validPolygons.length === 0) {
      return [];
    }

    // Random selection
    this.smallParks = [];
    const shuffled = this.shuffleArray([...validPolygons]);
    for (let i = 0; i < Math.min(this.config.numSmallParks, shuffled.length); i++) {
      this.smallParks.push(shuffled[i]);
    }

    // Add to tensor field (appending to existing big parks)
    this.tensorField.parks = [...this.bigParks, ...this.smallParks];

    return this.smallParks;
  }

  /**
   * Check if a point is inside any park
   */
  isInPark(point: Vector2): boolean {
    for (const park of this.parks) {
      if (PolygonUtil.insidePolygon(point, park)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Calculate polygon area using shoelace formula
   */
  private calculatePolygonArea(polygon: Vector2[]): number {
    if (polygon.length < 3) return 0;

    let area = 0;
    for (let i = 0; i < polygon.length; i++) {
      const j = (i + 1) % polygon.length;
      area += polygon[i].x * polygon[j].y;
      area -= polygon[j].x * polygon[i].y;
    }
    return Math.abs(area) / 2;
  }

  /**
   * Get polygon center (centroid)
   */
  private getPolygonCenter(polygon: Vector2[]): Vector2 {
    if (polygon.length === 0) {
      return new Vector2(0, 0);
    }

    let sumX = 0;
    let sumY = 0;
    for (const p of polygon) {
      sumX += p.x;
      sumY += p.y;
    }
    return new Vector2(sumX / polygon.length, sumY / polygon.length);
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   */
  private shuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
}
