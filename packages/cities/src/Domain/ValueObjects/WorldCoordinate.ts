/**
 * WorldCoordinate Value Object
 *
 * Represents a 3D coordinate in World Space (Three.js Y-up).
 * The SceneCoordinator is the ONLY module that converts from
 * Canvas 2D coordinates to World 3D coordinates.
 *
 * @see PLAN-3D-Refinado.md - Section 1.2: Regla de Oro
 */

import type { CanvasCoordinate } from '../../Shared/Types/scene3d';

/**
 * Immutable World 3D coordinate
 *
 * Coordinate system:
 * - X: World X (derived from canvas X, centered)
 * - Y: Height/Elevation (Y-up standard)
 * - Z: World Z (derived from canvas Y, negated and centered)
 */
export class WorldCoordinate {
  readonly x: number;
  readonly y: number;
  readonly z: number;

  private constructor(x: number, y: number, z: number) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  /**
   * Create from raw coordinates
   */
  static from(x: number, y: number, z: number): WorldCoordinate {
    return new WorldCoordinate(x, y, z);
  }

  /**
   * Create from array [x, y, z]
   */
  static fromArray(coords: [number, number, number]): WorldCoordinate {
    return new WorldCoordinate(coords[0], coords[1], coords[2]);
  }

  /**
   * Convert to array for Three.js
   */
  toArray(): [number, number, number] {
    return [this.x, this.y, this.z];
  }

  /**
   * Convert to Vector3-like object
   */
  toVector3(): { x: number; y: number; z: number } {
    return { x: this.x, y: this.y, z: this.z };
  }

  /**
   * Create a new coordinate with different elevation
   */
  withElevation(elevation: number): WorldCoordinate {
    return new WorldCoordinate(this.x, elevation, this.z);
  }

  /**
   * Distance to another world coordinate (ignoring elevation)
   */
  distanceHorizontal(other: WorldCoordinate): number {
    const dx = this.x - other.x;
    const dz = this.z - other.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  /**
   * Distance to another world coordinate (3D)
   */
  distance3D(other: WorldCoordinate): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const dz = this.z - other.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Equality check
   */
  equals(other: WorldCoordinate): boolean {
    return this.x === other.x && this.y === other.y && this.z === other.z;
  }

  /**
   * String representation for debugging
   */
  toString(): string {
    return `WorldCoordinate(${this.x.toFixed(2)}, ${this.y.toFixed(2)}, ${this.z.toFixed(2)})`;
  }
}

/**
 * Convert multiple canvas coordinates to world coordinates
 * @internal Used by SceneCoordinator
 */
export function canvasPolygonToWorld(
  canvasPolygon: CanvasCoordinate[],
  centerX: number,
  centerY: number,
  elevation: number,
): WorldCoordinate[] {
  return canvasPolygon.map(c =>
    WorldCoordinate.from(
      -(c.x - centerX), // worldX = -(canvasX - centerX) — flipped
      elevation, // worldY = elevation (height)
      -(c.y - centerY), // worldZ = -(canvasY - centerY)
    ),
  );
}
