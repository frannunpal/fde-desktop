/**
 * GridStorage - Spatial hash for streamline collision detection
 *
 * Uses d3-quadtree for efficient nearest-neighbor queries.
 * Replaces manual grid implementation from MapGenerator.
 *
 * @see MapGenerator/src/ts/impl/grid_storage.ts
 * @see ACTION_PLAN.md - d3-quadtree vs GridStorage casero
 */

import { quadtree, type Quadtree, type QuadtreeLeaf } from 'd3-quadtree';
import { Vector2 } from 'three';

/**
 * Point data stored in quadtree
 */
interface QuadPoint {
  x: number;
  y: number;
  /** Original vector reference */
  vector: Vector2;
}

/**
 * Spatial storage for streamline points
 * Enables efficient collision detection
 */
export class GridStorage {
  private quadtree: Quadtree<QuadPoint>;
  private bounds: { min: Vector2; max: Vector2 };
  private pointCount: number = 0;

  /**
   * Create a new GridStorage
   * @param worldDimensions - Size of the world
   * @param origin - Origin point (typically 0,0)
   * @param dsep - Minimum separation distance between points
   */
  private dsep: number;
  constructor(worldDimensions: Vector2, origin: Vector2, dsep: number) {
    this.dsep = dsep;
    this.bounds = {
      min: origin.clone(),
      max: origin.clone().add(worldDimensions),
    };

    this.quadtree = quadtree<QuadPoint>()
      .x(p => p.x)
      .y(p => p.y)
      .extent([
        [origin.x, origin.y],
        [origin.x + worldDimensions.x, origin.y + worldDimensions.y],
      ]);
  }

  /**
   * Add a single sample point
   * Does not enforce separation - use isValidSample first
   */
  addSample(v: Vector2): void {
    this.quadtree.add({ x: v.x, y: v.y, vector: v });
    this.pointCount++;
  }

  /**
   * Add all points from a polyline
   */
  addPolyline(line: Vector2[]): void {
    for (const v of line) {
      this.addSample(v);
    }
  }

  /**
   * Add all samples from another GridStorage
   */
  addAll(other: GridStorage): void {
    const points = other.quadtree.data();
    for (const p of points) {
      this.addSample(p.vector);
    }
  }

  /**
   * Check if a point is valid (no nearby points within dsep)
   * @param v - Point to check
   * @param dSq - Squared distance threshold (defaults to dsep²)
   */
  isValidSample(v: Vector2, dSq?: number): boolean {
    const testDistSq = dSq ?? this.dsep * this.dsep;
    const testDist = Math.sqrt(testDistSq);

    // Find closest point within testDist
    const closest = this.quadtree.find(v.x, v.y, testDist);

    // Valid if no point found within distance
    return closest === undefined;
  }

  /**
   * Get all points within a distance of a point
   * @param v - Center point
   * @param distance - Search radius
   */
  getNearbyPoints(v: Vector2, distance: number): Vector2[] {
    const results: Vector2[] = [];
    const distSq = distance * distance;

    this.quadtree.visit((node, x0, y0, x1, y1) => {
      // Skip if this node's bounds are outside search radius
      if (x1 < v.x - distance || x0 > v.x + distance) return true;
      if (y1 < v.y - distance || y0 > v.y + distance) return true;

      // Check points in leaf nodes
      if (node.length !== undefined) {
        // Leaf node - check each point
        const leaf = node as QuadtreeLeaf<QuadPoint>[];
        for (const p of leaf) {
          if (p && p.data) {
            const dx = p.data.x - v.x;
            const dy = p.data.y - v.y;
            if (dx * dx + dy * dy < distSq) {
              results.push(p.data.vector);
            }
          }
        }
      }

      return false; // Continue visiting
    });

    return results;
  }

  /**
   * Find the closest point to a given location
   * @param v - Point to search from
   * @param radius - Maximum search distance (defaults to dsep)
   */
  findClosest(v: Vector2, radius?: number): Vector2 | null {
    const r = radius ?? this.dsep;
    const closest = this.quadtree.find(v.x, v.y, r);
    return closest ? closest.vector : null;
  }

  /**
   * Get total number of points stored
   */
  size(): number {
    return this.pointCount;
  }

  /**
   * Get all stored points
   */
  data(): Vector2[] {
    return this.quadtree.data().map(p => p.vector);
  }

  /**
   * Reset the storage
   */
  reset(): void {
    this.quadtree = quadtree<QuadPoint>()
      .x(p => p.x)
      .y(p => p.y)
      .extent([
        [this.bounds.min.x, this.bounds.min.y],
        [this.bounds.max.x, this.bounds.max.y],
      ]);
    this.pointCount = 0;
  }

  /**
   * Check if point is within bounds
   */
  isInBounds(v: Vector2): boolean {
    return (
      v.x >= this.bounds.min.x &&
      v.x <= this.bounds.max.x &&
      v.y >= this.bounds.min.y &&
      v.y <= this.bounds.max.y
    );
  }
}
