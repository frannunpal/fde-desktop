/**
 * CanvasWrapper - Abstraction for Canvas 2D drawing operations
 *
 * Provides a clean interface for drawing operations on an HTMLCanvasElement.
 * Handles device pixel ratio scaling for crisp rendering on high-DPI displays.
 *
 * @remarks
 * Simplified from original AbstractCanvasWrapper + DefaultCanvasWrapper.
 * RoughCanvasWrapper (sketch style) not included - can be added later if needed.
 *
 * @see MapGenerator/src/ts/ui/canvas_wrapper.ts
 */

import { Vector2 } from 'three';

/**
 * Wrapper for Canvas 2D rendering context with convenient drawing methods.
 */
export class CanvasWrapper {
  /** The underlying 2D rendering context */
  readonly ctx: CanvasRenderingContext2D;

  private _width: number;
  private _height: number;
  private dpr: number;

  /**
   * Create a new CanvasWrapper.
   *
   * @param canvas - The HTMLCanvasElement to wrap
   * @param containerWidth - Initial width in CSS pixels
   * @param containerHeight - Initial height in CSS pixels
   */
  constructor(canvas: HTMLCanvasElement, containerWidth: number, containerHeight: number) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D context from canvas');
    }
    this.ctx = context;
    this._width = containerWidth;
    this._height = containerHeight;
    this.dpr = window.devicePixelRatio || 1;
    this.updateContainerSize(containerWidth, containerHeight);
  }

  // ============================================================================
  // Properties
  // ============================================================================

  /** Current width in CSS pixels */
  get width(): number {
    return this._width;
  }

  /** Current height in CSS pixels */
  get height(): number {
    return this._height;
  }

  // ============================================================================
  // Canvas Setup
  // ============================================================================

  /**
   * Update the canvas size.
   * Handles device pixel ratio for crisp rendering on high-DPI displays.
   *
   * @param width - New width in CSS pixels
   * @param height - New height in CSS pixels
   */
  updateContainerSize(width: number, height: number): void {
    this._width = width;
    this._height = height;
    this.dpr = window.devicePixelRatio || 1;

    // Set actual canvas size (scaled for DPI)
    this.ctx.canvas.width = width * this.dpr;
    this.ctx.canvas.height = height * this.dpr;

    // Set CSS display size
    this.ctx.canvas.style.width = `${width}px`;
    this.ctx.canvas.style.height = `${height}px`;

    // Scale context for DPI
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Clear the entire canvas.
   */
  clearCanvas(): void {
    this.ctx.clearRect(0, 0, this._width, this._height);
  }

  // ============================================================================
  // Style Methods
  // ============================================================================

  /**
   * Set the fill style color.
   *
   * @param color - CSS color string (e.g., '#ff0000', 'rgb(255,0,0)')
   */
  setFillStyle(color: string): void {
    this.ctx.fillStyle = color;
  }

  /**
   * Set the stroke style color.
   *
   * @param color - CSS color string
   */
  setStrokeStyle(color: string): void {
    this.ctx.strokeStyle = color;
  }

  /**
   * Set the line width for strokes.
   *
   * @param width - Line width in pixels
   */
  setLineWidth(width: number): void {
    this.ctx.lineWidth = width;
  }

  /**
   * Set the global alpha transparency.
   *
   * @param alpha - Alpha value (0 = transparent, 1 = opaque)
   */
  setGlobalAlpha(alpha: number): void {
    this.ctx.globalAlpha = alpha;
  }

  /**
   * Set the line dash pattern for strokes.
   *
   * @param segments - Array of dash/gap lengths (e.g., [10, 5] for 10px dash, 5px gap)
   */
  setLineDash(segments: number[]): void {
    this.ctx.setLineDash(segments);
  }

  /**
   * Reset line dash to solid.
   */
  resetLineDash(): void {
    this.ctx.setLineDash([]);
  }

  // ============================================================================
  // Drawing Methods
  // ============================================================================

  /**
   * Draw a filled and/or stroked polygon.
   *
   * @param polygon - Array of Vector2 points defining the polygon
   * @param fill - Whether to fill the polygon (default: true)
   * @param stroke - Whether to stroke the polygon (default: true)
   */
  drawPolygon(polygon: Vector2[], fill = true, stroke = true): void {
    if (polygon.length < 3) return;

    this.ctx.beginPath();
    this.ctx.moveTo(polygon[0].x, polygon[0].y);

    for (let i = 1; i < polygon.length; i++) {
      this.ctx.lineTo(polygon[i].x, polygon[i].y);
    }

    this.ctx.closePath();

    if (fill) {
      this.ctx.fill();
    }
    if (stroke) {
      this.ctx.stroke();
    }
  }

  /**
   * Draw a polyline (connected line segments).
   *
   * @param line - Array of Vector2 points
   */
  drawPolyline(line: Vector2[]): void {
    if (line.length < 2) return;

    this.ctx.beginPath();
    this.ctx.moveTo(line[0].x, line[0].y);

    for (let i = 1; i < line.length; i++) {
      this.ctx.lineTo(line[i].x, line[i].y);
    }

    this.ctx.stroke();
  }

  /**
   * Draw a filled rectangle.
   *
   * @param x - X position
   * @param y - Y position
   * @param w - Width
   * @param h - Height
   * @param stroke - Whether to stroke the rectangle (default: false)
   */
  drawRectangle(x: number, y: number, w: number, h: number, stroke = false): void {
    this.ctx.beginPath();
    this.ctx.rect(x, y, w, h);
    this.ctx.fill();

    if (stroke) {
      this.ctx.stroke();
    }
  }

  /**
   * Draw a filled circle.
   *
   * @param centre - Center point
   * @param radius - Radius in pixels
   * @param stroke - Whether to stroke the circle (default: false)
   */
  drawCircle(centre: Vector2, radius: number, stroke = false): void {
    this.ctx.beginPath();
    this.ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    this.ctx.fill();

    if (stroke) {
      this.ctx.stroke();
    }
  }

  /**
   * Draw a line segment between two points.
   *
   * @param start - Start point
   * @param end - End point
   */
  drawLine(start: Vector2, end: Vector2): void {
    this.ctx.beginPath();
    this.ctx.moveTo(start.x, start.y);
    this.ctx.lineTo(end.x, end.y);
    this.ctx.stroke();
  }

  /**
   * Draw a cross marker at a point.
   * Useful for debug visualization.
   *
   * @param center - Center point
   * @param size - Size of the cross arms
   */
  drawCross(center: Vector2, size: number): void {
    const half = size / 2;
    this.ctx.beginPath();
    this.ctx.moveTo(center.x - half, center.y);
    this.ctx.lineTo(center.x + half, center.y);
    this.ctx.moveTo(center.x, center.y - half);
    this.ctx.lineTo(center.x, center.y + half);
    this.ctx.stroke();
  }

  /**
   * Draw text at a position.
   *
   * @param text - Text to draw
   * @param position - Position to draw at
   * @param options - Text rendering options
   */
  drawText(
    text: string,
    position: Vector2,
    options: {
      font?: string;
      color?: string;
      align?: CanvasTextAlign;
      baseline?: CanvasTextBaseline;
    } = {},
  ): void {
    const { font = '12px sans-serif', color = '#000', align = 'left', baseline = 'top' } = options;

    this.ctx.font = font;
    this.ctx.fillStyle = color;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = baseline;
    this.ctx.fillText(text, position.x, position.y);
  }

  // ============================================================================
  // Path Operations
  // ============================================================================

  /**
   * Begin a new path.
   */
  beginPath(): void {
    this.ctx.beginPath();
  }

  /**
   * Move to a point without drawing.
   */
  moveTo(point: Vector2): void {
    this.ctx.moveTo(point.x, point.y);
  }

  /**
   * Draw a line to a point.
   */
  lineTo(point: Vector2): void {
    this.ctx.lineTo(point.x, point.y);
  }

  /**
   * Close the current path.
   */
  closePath(): void {
    this.ctx.closePath();
  }

  /**
   * Fill the current path.
   */
  fill(): void {
    this.ctx.fill();
  }

  /**
   * Stroke the current path.
   */
  stroke(): void {
    this.ctx.stroke();
  }
}
