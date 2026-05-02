/**
 * SceneCoordinator Service
 *
 * THE SINGLE SOURCE OF TRUTH for all coordinate transformations.
 * This service implements the "One Transformation Rule" from PLAN-3D-Refinado.md:
 *
 *   worldX = canvasX - centerX
 *   worldY = elevation (Y is up)
 *   worldZ = -(canvasY - centerY)
 *
 * No other component should perform coordinate transformations.
 * All geometry is created directly in World Space Y-up.
 *
 * @see PLAN-3D-Refinado.md - Section 1.2: Regla de Oro: Una Sola Transformación
 */

import type { CanvasCoordinate } from '../../Shared/Types/scene3d'
import { WorldCoordinate, canvasPolygonToWorld } from '../../Domain/ValueObjects/WorldCoordinate'
import { SceneBounds } from '../../Domain/ValueObjects/SceneBounds'
import type { Building } from '../../Domain/Entities/Building'

/**
 * Geometry creation parameters (without Three.js dependencies)
 */
export interface TerrainGeometryParams {
  points: Array<{ x: number; y: number; z: number }>
  elevation: number
  zLevel: number
}

export interface BuildingMatrixParams {
  position: [number, number, number]
  rotation: number
  scale: [number, number, number]
}

/**
 * SceneCoordinator - Central coordinator for scene geometry
 *
 * This is a pure service with no dependencies on Three.js or React.
 * It can be tested without a browser.
 */
export class SceneCoordinator {
  private bounds: SceneBounds | null = null
  private centerX: number = 0
  private centerY: number = 0

  /**
   * Initialize the coordinator with canvas dimensions
   *
   * @param width - Canvas width in pixels/units
   * @param height - Canvas height in pixels/units
   */
  initialize(width: number, height: number): void {
    this.centerX = width / 2
    this.centerY = height / 2
    this.bounds = SceneBounds.fromCanvasDimensions(width, height)
  }

  /**
   * Initialize with a polygon (for irregular bounds)
   *
   * @param polygon - Canvas coordinates defining the bounding polygon
   */
  initializeFromPolygon(polygon: CanvasCoordinate[]): void {
    if (polygon.length === 0) {
      throw new Error('Cannot initialize from empty polygon')
    }
    this.bounds = SceneBounds.fromCanvasPolygon(polygon)

    // Calculate center from polygon
    let sumX = 0, sumY = 0
    for (const point of polygon) {
      sumX += point.x
      sumY += point.y
    }
    this.centerX = sumX / polygon.length
    this.centerY = sumY / polygon.length
  }

  /**
   * Get the scene bounds
   */
  getBounds(): SceneBounds {
    if (!this.bounds) {
      throw new Error('SceneCoordinator not initialized. Call initialize() first.')
    }
    return this.bounds
  }

  /**
   * Get the center offset (canvas center)
   */
  getCenterOffset(): { x: number; y: number } {
    return { x: this.centerX, y: this.centerY }
  }

  /**
   * THE CANONICAL TRANSFORMATION METHOD
   *
   * Converts canvas coordinates to world coordinates.
   * This is the ONLY place where this transformation happens.
   *
   * Canvas 2D: origin top-left, X→right, Y→down
   * World 3D: origin center, X→right (when viewed from Z+), Y→up, Z→toward camera
   *
   * @param canvasX - X coordinate in canvas space
   * @param canvasY - Y coordinate in canvas space (Y increases downward)
   * @param elevation - Height in world space (default 0 for ground)
   * @returns World coordinate
   */
  canvasToWorld(canvasX: number, canvasY: number, elevation: number = 0): WorldCoordinate {
    // Safety check: if not initialized, center will be 0,0 which produces invalid coords
    if (this.bounds === null) {
      console.warn('[SceneCoordinator] canvasToWorld called before initialization')
      // Return a valid coordinate anyway to prevent NaN propagation
      return WorldCoordinate.from(0, elevation, 0)
    }
    return WorldCoordinate.from(
      -(canvasX - this.centerX),  // worldX = -(canvasX - centerX) — flip X for correct orientation
      elevation,                   // worldY = elevation (Y-up)
      -(canvasY - this.centerY)    // worldZ = -(canvasY - centerY) — flip Y to Z
    )
  }

  /**
   * Convert world coordinates back to canvas
   *
   * @param worldX - X coordinate in world space
   * @param worldZ - Z coordinate in world space
   * @returns Canvas coordinate
   */
  worldToCanvas(worldX: number, worldZ: number): CanvasCoordinate {
    return {
      x: -worldX + this.centerX,    // canvasX = -worldX + centerX (inverse of flip)
      y: -worldZ + this.centerY     // canvasY = -worldZ + centerY
    }
  }

  /**
   * Convert a canvas polygon to world polygon
   */
  canvasPolygonToWorld(
    polygon: CanvasCoordinate[],
    elevation: number
  ): WorldCoordinate[] {
    return canvasPolygonToWorld(polygon, this.centerX, this.centerY, elevation)
  }

  /**
   * Get terrain geometry parameters for a polygon
   *
   * @param polygon - Canvas coordinates of the terrain polygon
   * @param elevation - Base elevation (default 0 for ground)
   * @param zLevel - Z-fighting offset (default 0)
   */
  getTerrainGeometryParams(
    polygon: CanvasCoordinate[],
    elevation: number = 0,
    zLevel: number = 0
  ): TerrainGeometryParams {
    const points = this.canvasPolygonToWorld(polygon, elevation + zLevel)
    return {
      points: points.map(p => p.toVector3()),
      elevation: elevation + zLevel,
      zLevel
    }
  }

  /**
   * Calculate building instance matrices
   *
   * This is the ONLY method that calculates building positioning.
   * Buildings are placed at their footprint center with height variation.
   * Footprints can be rotated rectangles (parallelograms) - we extract the angle
   * and apply it to the instance matrix.
   *
   * @param buildings - Array of building entities from domain
   * @param zLevel - Base elevation offset (default buildingsOffset from Z_LEVELS)
   */
  getBuildingMatrices(
    buildings: Building[],
    zLevel: number = 0.01
  ): BuildingMatrixParams[] {
    return buildings.map(building => {
      const footprint = building.footprint

      // Calculate rotation angle from footprint
      // Use first two vertices to get the direction of one edge
      // The angle is calculated in canvas space, then applied in world space
      const dx = footprint[1].x - footprint[0].x
      const dy = footprint[1].y - footprint[0].y
      const rotationAngle = Math.atan2(dy, dx)

      // Rotate footprint points to align with axes for bbox calculation
      const cos = Math.cos(-rotationAngle)
      const sin = Math.sin(-rotationAngle)

      let minX = Infinity, maxX = -Infinity
      let minY = Infinity, maxY = -Infinity

      for (const point of footprint) {
        // Rotate point to align with axes
        const rotatedX = point.x * cos - point.y * sin
        const rotatedY = point.x * sin + point.y * cos
        minX = Math.min(minX, rotatedX)
        maxX = Math.max(maxX, rotatedX)
        minY = Math.min(minY, rotatedY)
        maxY = Math.max(maxY, rotatedY)
      }

      // Center in rotated space
      const centerRotatedX = (minX + maxX) / 2
      const centerRotatedY = (minY + maxY) / 2

      // Un-rotate center to get back to canvas space
      const cos2 = Math.cos(rotationAngle)
      const sin2 = Math.sin(rotationAngle)
      const centerX = centerRotatedX * cos2 - centerRotatedY * sin2
      const centerY = centerRotatedX * sin2 + centerRotatedY * cos2

      // Convert to world space (canvasToWorld handles the flip)
      const worldPos = this.canvasToWorld(centerX, centerY, zLevel)

      // Building dimensions in rotated (aligned) space
      const width = maxX - minX
      const height = building.height
      const depth = maxY - minY

      // Note: We negate the rotation angle because:
      // - rotationAngle was calculated from canvas space
      // - In world space with Y-up and flip in X, we need to negate
      // - This makes buildings align with roads
      const worldRotation = -rotationAngle

      return {
        position: [worldPos.x, zLevel + height / 2, worldPos.z] as [number, number, number],
        rotation: worldRotation,
        scale: [width, height, depth] as [number, number, number]
      }
    })
  }

  /**
   * Get recommended camera position for viewing the entire scene
   *
   * Camera positioned to view scene from the south (matching 2D map orientation)
   *
   * @param distanceFactor - How much of the scene to show (default: see all)
   */
  getRecommendedCameraPosition(distanceFactor: number = 1.5): { x: number; y: number; z: number } {
    const bounds = this.getBounds()
    const maxDim = bounds.maxDimension

    // Camera position: elevated and at Z negative (south) to match 2D map orientation
    // 2D map: north is up (Y small), south is down (Y large)
    // 3D world: north = +Z, south = -Z (when camera looks at origin)
    return {
      x: 0,                                    // Centered on X
      y: maxDim * 0.5 * distanceFactor,        // Elevated to see ground
      z: -maxDim * distanceFactor               // Positioned at south, looking north
    }
  }

  /**
   * Get camera target (always scene center at ground level)
   */
  getCameraTarget(): { x: number; y: number; z: number } {
    const bounds = this.getBounds()
    return {
      x: bounds.center.x,
      y: 0,  // Ground level
      z: bounds.center.z
    }
  }

  /**
   * Reset the coordinator (useful for re-initialization)
   */
  reset(): void {
    this.bounds = null
    this.centerX = 0
    this.centerY = 0
  }

  /**
   * Check if the coordinator is initialized
   */
  isInitialized(): boolean {
    return this.bounds !== null
  }
}