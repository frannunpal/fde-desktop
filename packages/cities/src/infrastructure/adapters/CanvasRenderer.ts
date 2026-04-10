/**
 * CanvasRenderer - 2D map renderer with optional pseudo-3D buildings
 *
 * Renders a GeneratedMapData to a canvas using the DefaultStyle approach
 * from the original MapGenerator.
 *
 * @remarks
 * Render order:
 * 1. Background clear
 * 2. Sea polygon
 * 3. Coastline (wide stroke)
 * 4. Parks fill
 * 5. River
 * 6. Road outlines (wide strokes)
 * 7. Road inlines (actual colors)
 * 8. Buildings (when zoom >= 2)
 * 9. Building sides (pseudo-3D, when zoom >= 2.5)
 *
 * @see MapGenerator/src/ts/ui/style.ts (DefaultStyle)
 */

import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { ColourScheme, Building, applyDefaults } from '@/domain/entities';
import { GeneratedMapData } from '@/application/interfaces/IMapGenerator';

/**
 * Renderer for 2D map visualization with optional pseudo-3D buildings.
 */
export class CanvasRenderer {
  private readonly scheme: ColourScheme;

  /**
   * Create a new CanvasRenderer.
   *
   * @param controller - Domain controller for coordinate transforms
   * @param canvas - Canvas wrapper for drawing operations
   * @param colourScheme - Color scheme for rendering (defaults applied)
   */
  constructor(
    private readonly controller: DomainController,
    private readonly canvas: CanvasWrapper,
    colourScheme: ColourScheme
  ) {
    // Apply default cascade to ensure all colors are defined
    this.scheme = applyDefaults(colourScheme);
  }

  // ============================================================================
  // Main Render Method
  // ============================================================================

  /**
   * Render a complete map to the canvas.
   *
   * @param data - Generated map data (roads, sea, parks, river)
   * @param buildings - Array of building entities
   */
  draw(data: GeneratedMapData, buildings: Building[]): void {
    const scheme = this.scheme;

    // 1. Clear background
    this.canvas.clearCanvas();
    this.canvas.setFillStyle(scheme.bgColour);
    this.canvas.drawRectangle(0, 0, this.canvas.width, this.canvas.height);

    // 2. Sea polygon
    if (data.seaPolygon.length > 0) {
      const seaScreen = this.toScreen(data.seaPolygon);
      this.canvas.setFillStyle(scheme.seaColour);
      this.canvas.drawPolygon(seaScreen);
    }

    // 3. Coastline (wide stroke for visual appeal)
    if (data.coastline.length > 0) {
      const coastScreen = this.toScreen(data.coastline);
      this.canvas.setStrokeStyle(scheme.seaColour);
      this.canvas.setLineWidth(30);
      this.canvas.drawPolyline(coastScreen);
    }

    // 4. Parks
    if (scheme.grassColour && data.parks.length > 0) {
      this.canvas.setFillStyle(scheme.grassColour);
      for (const park of data.parks) {
        if (park.length >= 3) {
          this.canvas.drawPolygon(this.toScreen(park));
        }
      }
    }

    // 5. River
    if (data.riverPolygon.length > 0) {
      this.canvas.setFillStyle(scheme.seaColour);
      this.canvas.drawPolygon(this.toScreen(data.riverPolygon));
    }

    // 6. Road outlines (wider strokes for contrast)
    this.drawRoadOutlines(data);

    // 7. Road inlines (actual colors)
    this.drawRoadInlines(data);

    // 8. Buildings (when zoom >= 2)
    if (this.controller.zoom >= 2) {
      this.drawBuildings(buildings);
    }

    // 9. Frame overlay (optional)
    if (scheme.frameColour) {
      this.drawFrame();
    }
  }

  // ============================================================================
  // Road Rendering
  // ============================================================================

  /**
   * Draw road outlines (wider strokes for visual contrast).
   */
  private drawRoadOutlines(data: GeneratedMapData): void {
    // Main roads outline
    if (this.scheme.mainRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.mainRoadOutline);
      this.canvas.setLineWidth((this.scheme.mainWidth ?? 5) + this.scheme.outlineSize);
      for (const road of data.roads.main) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Major roads outline
    if (this.scheme.majorRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadOutline);
      this.canvas.setLineWidth((this.scheme.majorWidth ?? 4) + this.scheme.outlineSize);
      for (const road of data.roads.major) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Minor roads outline
    if (this.scheme.minorRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.minorRoadOutline);
      this.canvas.setLineWidth((this.scheme.minorWidth ?? 2) + this.scheme.outlineSize);
      for (const road of data.roads.minor) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }
  }

  /**
   * Draw road inlines (actual road colors).
   */
  private drawRoadInlines(data: GeneratedMapData): void {
    // Main roads
    if (this.scheme.mainRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.mainRoadColour);
      this.canvas.setLineWidth(this.scheme.mainWidth ?? 5);
      for (const road of data.roads.main) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Major roads
    if (this.scheme.majorRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadColour);
      this.canvas.setLineWidth(this.scheme.majorWidth ?? 4);
      for (const road of data.roads.major) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Minor roads
    if (this.scheme.minorRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.minorRoadColour);
      this.canvas.setLineWidth(this.scheme.minorWidth ?? 2);
      for (const road of data.roads.minor) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }
  }

  // ============================================================================
  // Building Rendering
  // ============================================================================

  /**
   * Draw buildings with optional pseudo-3D effect.
   */
  private drawBuildings(buildings: Building[]): void {
    const scheme = this.scheme;
    const zoom = this.controller.zoom;

    for (const building of buildings) {
      const screenFootprint = this.toScreen(building.footprint);

      // Pseudo-3D sides (when zoom >= 2.5 and color defined)
      if (zoom >= 2.5 && scheme.buildingSideColour && scheme.zoomBuildings !== false) {
        this.drawBuildingSides(screenFootprint, building.height);
      }

      // Building fill
      this.canvas.setFillStyle(scheme.buildingColour ?? scheme.bgColour);
      this.canvas.drawPolygon(screenFootprint);

      // Building stroke (outline)
      if (scheme.buildingStroke) {
        this.canvas.setStrokeStyle(scheme.buildingStroke);
        this.canvas.setLineWidth(1);
        this.canvas.drawPolygon(screenFootprint, true, true);
      }
    }
  }

  /**
   * Draw pseudo-3D building sides.
   * Uses perspective projection to create depth effect.
   *
   * @param footprint - Screen-space building footprint
   * @param height - Building height in world units
   */
  private drawBuildingSides(footprint: Vector2[], height: number): void {
    if (footprint.length < 3) return;

    const zoom = this.controller.zoom;
    const d = 1000 / zoom; // "Camera" distance
    const h = height * 0.3; // Scale factor for screen height
    const scale = d / (d - h);

    // Set side color
    this.canvas.setFillStyle(this.scheme.buildingSideColour!);

    // Draw each side as a quad
    for (let i = 0; i < footprint.length; i++) {
      const p1 = footprint[i];
      const p2 = footprint[(i + 1) % footprint.length];

      // Calculate perspective-projected top edge
      const centerX = (p1.x + p2.x) / 2;
      const centerY = (p1.y + p2.y) / 2;

      // Project points upward from center
      const p1Top = new Vector2(centerX + (p1.x - centerX) * scale, centerY + (p1.y - centerY) * scale - h * scale);
      const p2Top = new Vector2(centerX + (p2.x - centerX) * scale, centerY + (p2.y - centerY) * scale - h * scale);

      // Draw side quad
      this.canvas.beginPath();
      this.canvas.moveTo(p1);
      this.canvas.lineTo(p2);
      this.canvas.lineTo(p2Top);
      this.canvas.lineTo(p1Top);
      this.canvas.closePath();
      this.canvas.fill();
    }
  }

  // ============================================================================
  // Frame Overlay
  // ============================================================================

  /**
   * Draw a frame border around the canvas.
   */
  private drawFrame(): void {
    const scheme = this.scheme;
    const frameWidth = 10;

    this.canvas.setStrokeStyle(scheme.frameColour ?? '#000');
    this.canvas.setLineWidth(frameWidth);
    this.canvas.ctx.strokeRect(frameWidth / 2, frameWidth / 2, this.canvas.width - frameWidth, this.canvas.height - frameWidth);

    // Frame text (optional)
    if (scheme.frameTextColour && scheme.frameColour) {
      this.canvas.drawText('City Map', new Vector2(20, 20), {
        color: scheme.frameTextColour,
        font: '14px sans-serif',
      });
    }
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  /**
   * Convert an array of world coordinates to screen coordinates.
   *
   * @param points - Array of world-space points
   * @returns Array of screen-space points
   */
  private toScreen(points: Vector2[]): Vector2[] {
    return points.map((p) => this.controller.worldToScreen(p));
  }

  /**
   * Get the current color scheme (with defaults applied).
   */
  getColourScheme(): ColourScheme {
    return this.scheme;
  }
}