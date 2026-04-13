/**
 * DebugRenderer - Tensor field visualization for DebugView
 *
 * Renders tensor field data as cross glyphs showing major/minor eigenvectors.
 * Also shows field centers (grid fields as squares, radial fields as circles).
 *
 * @remarks
 * Used in DebugView mode to visualize the underlying tensor field structure.
 * Cross glyphs show tensor direction (major = red, minor = blue).
 *
 * @see MapGenerator/src/ts/ui/tensor_field_gui.ts
 */

import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { TensorField } from '../../domain/geometry/TensorField';
import { TENSOR_LINE_DIAMETER } from '../../domain/constants';

/**
 * Options for debug rendering.
 */
export interface DebugRenderOptions {
  /** Show tensor cross glyphs */
  showTensors: boolean;
  /** Show field centers (grid/radial origins) */
  showCenters: boolean;
  /** Show grid lines between field centers */
  showGridLines: boolean;
  /** Spacing between tensor samples in world units */
  tensorSpacing: number;
}

/**
 * Default debug render options.
 */
export const DEFAULT_DEBUG_OPTIONS: DebugRenderOptions = {
  showTensors: true,
  showCenters: true,
  showGridLines: false,
  tensorSpacing: 50,
};

/**
 * Renderer for tensor field debug visualization.
 */
export class DebugRenderer {
  /**
   * Create a new DebugRenderer.
   *
   * @param controller - Domain controller for coordinate transforms
   * @param canvas - Canvas wrapper for drawing operations
   * @param tensorField - Tensor field to visualize
   * @param options - Rendering options
   */
  constructor(
    private readonly controller: DomainController,
    private readonly canvas: CanvasWrapper,
    private readonly tensorField: TensorField,
    private readonly options: DebugRenderOptions = DEFAULT_DEBUG_OPTIONS,
  ) {}

  // ============================================================================
  // Main Render Method
  // ============================================================================

  /**
   * Render the tensor field debug visualization.
   */
  draw(): void {
    // Clear canvas with dark background
    this.canvas.clearCanvas();
    this.canvas.setFillStyle('#1a1a1a');
    this.canvas.drawRectangle(0, 0, this.canvas.width, this.canvas.height);

    // Draw grid lines first (behind everything)
    if (this.options.showGridLines) {
      this.drawGridLines();
    }

    // Draw field centers
    if (this.options.showCenters) {
      this.drawFieldCenters();
    }

    // Draw tensor glyphs
    if (this.options.showTensors) {
      this.drawTensorField();
    }
  }

  // ============================================================================
  // Tensor Field Rendering
  // ============================================================================

  /**
   * Draw tensor field as a grid of cross glyphs.
   * Each glyph shows major (red) and minor (blue) eigenvectors.
   */
  private drawTensorField(): void {
    const spacing = this.options.tensorSpacing;
    const dims = this.controller.worldDimensions();
    const halfLine = TENSOR_LINE_DIAMETER / 2;

    // Sample tensor field at regular intervals
    for (let x = 0; x < dims.x; x += spacing) {
      for (let y = 0; y < dims.y; y += spacing) {
        const worldPoint = new Vector2(x, y);
        this.drawTensorAt(worldPoint, halfLine);
      }
    }
  }

  /**
   * Draw a single tensor glyph at a world position.
   *
   * @param worldPoint - World coordinate to sample tensor at
   * @param halfLine - Half the glyph line length
   */
  private drawTensorAt(worldPoint: Vector2, halfLine: number): void {
    // Sample tensor at this point
    const tensor = this.tensorField.samplePoint(worldPoint);

    if (!tensor) return;

    // Convert to screen coordinates
    const screenPoint = this.controller.worldToScreen(worldPoint);

    // Get eigenvectors
    const major = tensor.getMajor();
    const minor = tensor.getMinor();

    // Scale lines based on magnitude
    const scale = tensor.r;

    // Draw major eigenvector (red)
    this.canvas.setStrokeStyle('#ff0000');
    this.canvas.setLineWidth(1.5);
    this.drawEigenvectorLine(screenPoint, major, halfLine * scale);

    // Draw minor eigenvector (blue)
    this.canvas.setStrokeStyle('#0000ff');
    this.canvas.setLineWidth(1);
    this.drawEigenvectorLine(screenPoint, minor, halfLine * scale * 0.5);
  }

  /**
   * Draw an eigenvector line centered at a point.
   *
   * @param center - Screen center point
   * @param direction - Direction unit vector
   * @param length - Half-length of the line
   */
  private drawEigenvectorLine(center: Vector2, direction: Vector2, length: number): void {
    const start = center.clone().sub(direction.clone().multiplyScalar(length));
    const end = center.clone().add(direction.clone().multiplyScalar(length));
    this.canvas.drawLine(start, end);
  }

  // ============================================================================
  // Field Centers Rendering
  // ============================================================================

  /**
   * Draw field centers for all basis fields.
   * Grid fields = red squares, Radial fields = blue circles.
   */
  private drawFieldCenters(): void {
    const fieldSize = 10;

    // Grid fields as squares
    this.canvas.setFillStyle('#ff000080');
    this.canvas.setStrokeStyle('#ff0000');
    this.canvas.setLineWidth(1);

    const gridFields = this.tensorField.getGridFields();
    for (const field of gridFields) {
      const center = this.controller.worldToScreen(field.centre);
      // Draw square
      this.canvas.ctx.beginPath();
      this.canvas.ctx.rect(
        center.x - fieldSize / 2,
        center.y - fieldSize / 2,
        fieldSize,
        fieldSize,
      );
      this.canvas.ctx.fill();
      this.canvas.ctx.stroke();
    }

    // Radial fields as circles
    this.canvas.setFillStyle('#0000ff80');
    this.canvas.setStrokeStyle('#0000ff');

    const radialFields = this.tensorField.getRadialFields();
    for (const field of radialFields) {
      const center = this.controller.worldToScreen(field.centre);
      this.canvas.drawCircle(center, fieldSize / 2, true);
    }
  }

  // ============================================================================
  // Grid Lines Rendering
  // ============================================================================

  /**
   * Draw grid lines connecting field centers.
   */
  private drawGridLines(): void {
    this.canvas.setStrokeStyle('#ffffff20');
    this.canvas.setLineWidth(0.5);

    const gridFields = this.tensorField.getGridFields();
    const radialFields = this.tensorField.getRadialFields();

    // Connect grid fields
    for (let i = 0; i < gridFields.length; i++) {
      for (let j = i + 1; j < gridFields.length; j++) {
        const p1 = this.controller.worldToScreen(gridFields[i].centre);
        const p2 = this.controller.worldToScreen(gridFields[j].centre);
        this.canvas.drawLine(p1, p2);
      }
    }

    // Connect radial fields to nearest grid field
    for (const radial of radialFields) {
      const radialCenter = this.controller.worldToScreen(radial.centre);
      let nearestGrid = gridFields[0];
      let minDist = Infinity;

      for (const grid of gridFields) {
        const dist = radial.centre.distanceTo(grid.centre);
        if (dist < minDist) {
          minDist = dist;
          nearestGrid = grid;
        }
      }

      if (nearestGrid) {
        const gridCenter = this.controller.worldToScreen(nearestGrid.centre);
        this.canvas.drawLine(radialCenter, gridCenter);
      }
    }
  }

  // ============================================================================
  // Options Management
  // ============================================================================

  /**
   * Update rendering options.
   *
   * @param options - Partial options to update
   */
  updateOptions(options: Partial<DebugRenderOptions>): void {
    Object.assign(this.options, options);
  }

  /**
   * Get current options.
   */
  getOptions(): DebugRenderOptions {
    return { ...this.options };
  }
}
