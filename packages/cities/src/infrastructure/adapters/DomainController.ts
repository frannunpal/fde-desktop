/**
 * DomainController - Pan/zoom/transform controller for map canvas
 *
 * Handles coordinate transformations between world space (map coordinates)
 * and screen space (canvas pixels).
 *
 * @remarks
 * Refactored from original DomainController (singleton) to instance-based
 * for better React integration and testability.
 *
 * @see MapGenerator/src/ts/ui/domain_controller.ts
 */

import { Vector2, MathUtils } from 'three';
import { ZOOM_LIMITS } from '../../domain/constants';

/**
 * Controller for coordinate transformations between world and screen space.
 * Manages pan and zoom operations for map rendering.
 */
export class DomainController {
  private _origin: Vector2;
  private _zoom: number;
  private _width: number;
  private _height: number;

  /**
   * Create a new DomainController instance.
   * @param width - Initial viewport width in pixels
   * @param height - Initial viewport height in pixels
   */
  constructor(width: number, height: number) {
    this._origin = new Vector2(0, 0);
    this._zoom = 1;
    this._width = width;
    this._height = height;
  }

  // ============================================================================
  // Getters / Setters
  // ============================================================================

  /**
   * Current zoom level (0.3 to 20).
   * Values are clamped to ZOOM_LIMITS.
   */
  get zoom(): number {
    return this._zoom;
  }

  set zoom(value: number) {
    this._zoom = MathUtils.clamp(value, ZOOM_LIMITS.min, ZOOM_LIMITS.max);
  }

  /**
   * Current world origin offset in world coordinates.
   * The origin represents the top-left corner of the viewport in world space.
   */
  get origin(): Vector2 {
    return this._origin;
  }

  /**
   * Viewport width in pixels.
   */
  get width(): number {
    return this._width;
  }

  /**
   * Viewport height in pixels.
   */
  get height(): number {
    return this._height;
  }

  // ============================================================================
  // Coordinate Transformations
  // ============================================================================

  /**
   * Convert a world coordinate to screen coordinate.
   *
   * @param v - Point in world space
   * @returns Point in screen space (pixels)
   *
   * @formula screen = (world - origin) * zoom
   */
  worldToScreen(v: Vector2): Vector2 {
    return v.clone().sub(this._origin).multiplyScalar(this._zoom);
  }

  /**
   * Convert a screen coordinate to world coordinate.
   *
   * @param v - Point in screen space (pixels)
   * @returns Point in world space
   *
   * @formula world = screen / zoom + origin
   */
  screenToWorld(v: Vector2): Vector2 {
    return v.clone().divideScalar(this._zoom).add(this._origin);
  }

  /**
   * Convert a screen coordinate to world coordinate before zoom change.
   * Used to maintain world position under cursor during zoom operations.
   *
   * @param v - Point in screen space (pixels)
   * @param newZoom - New zoom level to apply
   * @returns World coordinate before zoom change
   */
  zoomToWorld(v: Vector2, newZoom: number): Vector2 {
    const worldBefore = this.screenToWorld(v);
    this.zoom = newZoom;
    return worldBefore;
  }

  /**
   * Convert a world coordinate to screen coordinate with new zoom.
   *
   * @param v - Point in world space
   * @returns Point in screen space after zoom
   */
  zoomToScreen(v: Vector2): Vector2 {
    return this.worldToScreen(v);
  }

  /**
   * Get the visible world dimensions.
   * This represents how much of the world is currently visible.
   *
   * @returns Vector2 with visible world width and height
   */
  worldDimensions(): Vector2 {
    return new Vector2(this._width / this._zoom, this._height / this._zoom);
  }

  /**
   * Check if a world coordinate is currently visible on screen.
   *
   * @param v - Point in world space
   * @returns true if the point is within the viewport
   */
  onScreen(v: Vector2): boolean {
    const screen = this.worldToScreen(v);
    return screen.x >= 0 && screen.x <= this._width && screen.y >= 0 && screen.y <= this._height;
  }

  // ============================================================================
  // Pan Operations
  // ============================================================================

  /**
   * Pan the viewport by a delta in screen pixels.
   *
   * @param delta - Pan distance in screen pixels
   *
   * @remarks
   * The delta is converted to world coordinates based on current zoom.
   * Positive delta.x pans right (moves origin left).
   * Positive delta.y pans down (moves origin up).
   */
  pan(delta: Vector2): void {
    this._origin.add(delta.clone().divideScalar(this._zoom));
  }

  /**
   * Pan the viewport to center on a world coordinate.
   *
   * @param worldCenter - Target center point in world space
   */
  panTo(worldCenter: Vector2): void {
    const worldDims = this.worldDimensions();
    this._origin.set(worldCenter.x - worldDims.x / 2, worldCenter.y - worldDims.y / 2);
  }

  // ============================================================================
  // Zoom Operations
  // ============================================================================

  /**
   * Zoom to a specific level while keeping a screen point fixed.
   * This maintains the world position under the cursor during zoom.
   *
   * @param screenPoint - Screen coordinate to keep fixed (e.g., mouse position)
   * @param newZoom - Target zoom level
   */
  zoomAtPoint(screenPoint: Vector2, newZoom: number): void {
    // Convert screen point to world before zoom
    const worldPoint = this.screenToWorld(screenPoint);

    // Apply new zoom
    this.zoom = newZoom;

    // Calculate new origin so world point stays at same screen position
    // screen = (world - origin) * zoom
    // screenPoint = (worldPoint - newOrigin) * newZoom
    // newOrigin = worldPoint - screenPoint / newZoom
    const newOrigin = worldPoint.clone().sub(screenPoint.clone().divideScalar(newZoom));
    this._origin.copy(newOrigin);
  }

  // ============================================================================
  // Dimensions
  // ============================================================================

  /**
   * Update the viewport dimensions.
   *
   * @param width - New width in pixels
   * @param height - New height in pixels
   */
  updateDimensions(width: number, height: number): void {
    this._width = width;
    this._height = height;
  }

  // ============================================================================
  // Utility
  // ============================================================================

  /**
   * Reset the controller to default state.
   */
  reset(): void {
    this._origin.set(0, 0);
    this._zoom = 1;
  }

  /**
   * Create a copy of this controller with the same state.
   *
   * @returns New DomainController instance with identical state
   */
  clone(): DomainController {
    const controller = new DomainController(this._width, this._height);
    controller._origin = this._origin.clone();
    controller._zoom = this._zoom;
    return controller;
  }
}
