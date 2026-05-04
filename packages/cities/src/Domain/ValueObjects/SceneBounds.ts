/**
 * SceneBounds Value Object
 *
 * Represents the bounding box of a 3D scene in world coordinates.
 * Used for camera positioning, culling, and coordinate transformations.
 *
 * @see PLAN-3D-Refinado.md - Section 1.1: Capas Hexagonales
 */

import type { CanvasCoordinate } from '../../Shared/Types/scene3d';

/**
 * Immutable scene bounds in world coordinates
 */
export class SceneBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;

  private constructor(minX: number, maxX: number, minZ: number, maxZ: number) {
    this.minX = minX;
    this.maxX = maxX;
    this.minZ = minZ;
    this.maxZ = maxZ;
  }

  /**
   * Create from canvas dimensions
   *
   * @param canvasWidth - Width of the canvas (2D map)
   * @param canvasHeight - Height of the canvas (2D map)
   * @returns SceneBounds centered at origin
   */
  static fromCanvasDimensions(canvasWidth: number, canvasHeight: number): SceneBounds {
    // Center at origin: coords range from -width/2 to +width/2
    const halfWidth = canvasWidth / 2;
    const halfHeight = canvasHeight / 2;

    // In world space: x = canvasX - centerX, z = -(canvasY - centerY)
    // So min/max are:
    return new SceneBounds(
      -halfWidth, // minX
      halfWidth, // maxX
      -halfHeight, // minZ
      halfHeight, // maxZ
    );
  }

  /**
   * Create from canvas polygon (convex hull)
   *
   * @param polygon - Polygon vertices in canvas space
   * @returns SceneBounds enclosing the polygon in world space
   */
  static fromCanvasPolygon(polygon: CanvasCoordinate[]): SceneBounds {
    if (polygon.length === 0) {
      throw new Error('Cannot create SceneBounds from empty polygon');
    }

    // Find bounds in canvas space
    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;

    for (const point of polygon) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }

    // Center offsets
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    // Convert to world space: x = canvasX - centerX, z = -(canvasY - centerY)
    // The transformation mirrors and centers, so min/max swap for Z:
    return new SceneBounds(
      minX - centerX, // worldMinX
      maxX - centerX, // worldMaxX
      -(maxY - centerY), // worldMinZ (negated max becomes min)
      -(minY - centerY), // worldMaxZ (negated min becomes max)
    );
  }

  /**
   * Create from explicit world coordinates
   */
  static fromWorldBounds(minX: number, maxX: number, minZ: number, maxZ: number): SceneBounds {
    return new SceneBounds(minX, maxX, minZ, maxZ);
  }

  /**
   * Get the center of the bounds in world space (always at y=0 ground level)
   */
  get center(): { x: number; z: number } {
    return {
      x: (this.minX + this.maxX) / 2,
      z: (this.minZ + this.maxZ) / 2,
    };
  }

  /**
   * Get the size of the bounds
   */
  get size(): { x: number; z: number } {
    return {
      x: this.maxX - this.minX,
      z: this.maxZ - this.minZ,
    };
  }

  /**
   * Get the maximum dimension (for camera fitting)
   */
  get maxDimension(): number {
    return Math.max(this.size.x, this.size.z);
  }

  /**
   * Get the diagonal length
   */
  get diagonal(): number {
    const sx = this.size.x;
    const sz = this.size.z;
    return Math.sqrt(sx * sx + sz * sz);
  }

  /**
   * Check if a point is inside the bounds (XZ plane only)
   */
  containsPoint(x: number, z: number): boolean {
    return x >= this.minX && x <= this.maxX && z >= this.minZ && z <= this.maxZ;
  }

  /**
   * Get bounds as array for Three.js Box3
   */
  toBox3Array(): [number, number, number, number, number, number] {
    return [
      this.minX,
      0,
      this.minZ, // min
      this.maxX,
      0,
      this.maxZ, // max (ground level)
    ];
  }

  /**
   * Expand bounds by a margin
   */
  expand(margin: number): SceneBounds {
    return new SceneBounds(
      this.minX - margin,
      this.maxX + margin,
      this.minZ - margin,
      this.maxZ + margin,
    );
  }

  /**
   * Create a bounds that includes this bounds and another
   */
  union(other: SceneBounds): SceneBounds {
    return new SceneBounds(
      Math.min(this.minX, other.minX),
      Math.max(this.maxX, other.maxX),
      Math.min(this.minZ, other.minZ),
      Math.max(this.maxZ, other.maxZ),
    );
  }

  /**
   * String representation for debugging
   */
  toString(): string {
    return `SceneBounds(X:[${this.minX.toFixed(1)}, ${this.maxX.toFixed(1)}], Z:[${this.minZ.toFixed(1)}, ${this.maxZ.toFixed(1)}])`;
  }

  /**
   * Equality check
   */
  equals(other: SceneBounds): boolean {
    return (
      this.minX === other.minX &&
      this.maxX === other.maxX &&
      this.minZ === other.minZ &&
      this.maxZ === other.maxZ
    );
  }
}
