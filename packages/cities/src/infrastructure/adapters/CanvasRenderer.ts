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
 * 6. Road outlines (wide strokes, scaled by zoom)
 * 7. Road inlines (actual colors, scaled by zoom)
 * 8. Buildings
 * 9. Building sides (pseudo-3D, when zoom >= 2.5)
 *
 * @see MapGenerator/src/ts/ui/style.ts (DefaultStyle)
 */

import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import { ColourScheme, Building, applyDefaults } from '../../domain/entities';
import type { GeneratedMapData } from '../../application/interfaces/IMapGenerator';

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
    colourScheme: ColourScheme,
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
    // Guard: check if we have any data to render
    const hasRoads =
      data.roads &&
      (data.roads.main.length > 0 || data.roads.major.length > 0 || data.roads.minor.length > 0);
    const hasOtherData =
      data.seaPolygon.length > 0 ||
      data.coastline.length > 0 ||
      data.riverPolygon.length > 0 ||
      data.parks.length > 0;
    if (!hasRoads && !hasOtherData && buildings.length === 0) {
      return;
    }

    const scheme = this.scheme;
    const zoom = this.controller.zoom;

    // 1. Clear background
    this.canvas.clearCanvas();
    this.canvas.setFillStyle(scheme.bgColour);
    this.canvas.drawRectangle(0, 0, this.canvas.width, this.canvas.height);

    // 2. Sea polygon
    if (data.seaPolygon.length > 0) {
      const seaScreen = this.toScreen(data.seaPolygon);
      this.canvas.setFillStyle(scheme.seaColour);
      this.canvas.setStrokeStyle(scheme.seaColour);
      this.canvas.setLineWidth(0.1);
      this.canvas.drawPolygon(seaScreen);
    }

    // 3. Coastline (wide stroke - same color as background for "beach" effect)
    if (data.coastline.length > 0) {
      const coastScreen = this.toScreen(data.coastline);
      this.canvas.setStrokeStyle(scheme.bgColour);
      this.canvas.setLineWidth(30 * zoom);
      this.canvas.drawPolyline(coastScreen);
    }

    // 4. Parks
    if (scheme.grassColour && data.parks.length > 0) {
      this.canvas.setFillStyle(scheme.grassColour);
      this.canvas.setLineWidth(1);
      for (const park of data.parks) {
        if (park.length >= 3) {
          this.canvas.drawPolygon(this.toScreen(park));
        }
      }
    }

    // 5. River
    if (data.riverPolygon.length > 0) {
      this.canvas.setFillStyle(scheme.seaColour);
      this.canvas.setStrokeStyle(scheme.seaColour);
      this.canvas.setLineWidth(1);
      this.canvas.drawPolygon(this.toScreen(data.riverPolygon));
    }

    // 6. Road outlines (wider strokes for contrast, scaled by zoom)
    this.drawRoadOutlines(data, zoom);

    // 7. Road inlines (actual road colors, scaled by zoom)
    this.drawRoadInlines(data, zoom);

    // 8. Buildings (always visible)
    this.drawBuildings(buildings, zoom);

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
   * Widths are scaled by zoom level.
   */
  private drawRoadOutlines(data: GeneratedMapData, zoom: number): void {
    const outlineSize = this.scheme.outlineSize ?? 1;

    // Minor roads outline
    if (this.scheme.minorRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.minorRoadOutline);
      this.canvas.setLineWidth((outlineSize + (this.scheme.minorWidth ?? 2)) * zoom);
      for (const road of data.roads.minor) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Major roads outline
    if (this.scheme.majorRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadOutline);
      this.canvas.setLineWidth((outlineSize + (this.scheme.majorWidth ?? 4)) * zoom);
      for (const road of data.roads.major) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Main roads outline (includes coastline roads at same width)
    if (this.scheme.mainRoadOutline) {
      this.canvas.setStrokeStyle(this.scheme.mainRoadOutline);
      this.canvas.setLineWidth((outlineSize + (this.scheme.mainWidth ?? 5)) * zoom);
      for (const road of data.roads.main) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
      for (const road of data.coastlineRoads) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Secondary river road outline (treated as major road)
    if (this.scheme.majorRoadOutline && data.secondaryRiver.length > 0) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadOutline);
      this.canvas.setLineWidth((outlineSize + (this.scheme.majorWidth ?? 4)) * zoom);
      this.canvas.drawPolyline(this.toScreen(data.secondaryRiver));
    }
  }

  /**
   * Draw road inlines (actual road colors).
   * Widths are scaled by zoom level.
   */
  private drawRoadInlines(data: GeneratedMapData, zoom: number): void {
    // Minor roads
    if (this.scheme.minorRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.minorRoadColour);
      this.canvas.setLineWidth((this.scheme.minorWidth ?? 2) * zoom);
      for (const road of data.roads.minor) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Major roads
    if (this.scheme.majorRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadColour);
      this.canvas.setLineWidth((this.scheme.majorWidth ?? 4) * zoom);
      for (const road of data.roads.major) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Main roads (includes coastline roads at same color)
    if (this.scheme.mainRoadColour) {
      this.canvas.setStrokeStyle(this.scheme.mainRoadColour);
      this.canvas.setLineWidth((this.scheme.mainWidth ?? 5) * zoom);
      for (const road of data.roads.main) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
      for (const road of data.coastlineRoads) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Secondary river road (treated as major road color)
    if (this.scheme.majorRoadColour && data.secondaryRiver.length > 0) {
      this.canvas.setStrokeStyle(this.scheme.majorRoadColour);
      this.canvas.setLineWidth((this.scheme.majorWidth ?? 4) * zoom);
      this.canvas.drawPolyline(this.toScreen(data.secondaryRiver));
    }
  }

  // ============================================================================
  // Building Rendering
  // ============================================================================

  /**
   * Draw buildings with optional pseudo-3D effect.
   */
  private drawBuildings(buildings: Building[], zoom: number): void {
    const scheme = this.scheme;

    for (const building of buildings) {
      const screenFootprint = this.toScreen(building.footprint);

      // Pseudo-3D sides (when zoom >= 2.5)
      if (zoom >= 2.5 && scheme.buildingSideColour) {
        this.drawBuildingSides(screenFootprint, building.height, zoom);
      }
    }

    // Draw building fills (after sides for correct z-order)
    this.canvas.setLineWidth(1);
    for (const building of buildings) {
      const screenFootprint = this.toScreen(building.footprint);

      // Building fill
      this.canvas.setFillStyle(scheme.buildingColour ?? scheme.bgColour);
      this.canvas.drawPolygon(screenFootprint);

      // Building stroke (outline)
      if (scheme.buildingStroke) {
        this.canvas.setStrokeStyle(scheme.buildingStroke);
        this.canvas.drawPolygon(screenFootprint, false, true);
      }
    }
  }

  /**
   * Draw pseudo-3D building sides.
   * Uses perspective projection to create depth effect.
   *
   * Based on MapGenerator/src/ts/ui/buildings.ts:55-62
   * - Proyecta CADA VÉRTICE del footprint hacia arriba
   * - Ordena sides por distancia al centro (z-order correcto)
   *
   * @param footprint - Screen-space building footprint
   * @param height - Building height in world units
   */
  private drawBuildingSides(footprint: Vector2[], height: number, zoom: number): void {
    if (footprint.length < 3) return;

    // Perspective parameters (from original MapGenerator)
    const d = 1000 / zoom; // "Camera" distance from viewport
    const h = height * 0.3; // Scaled height for screen
    const scale = d / (d - h); // Perspective scale factor

    // Project each vertex upward
    const roof: Vector2[] = footprint.map(v => {
      // Direction is up-left from screen (isometric-like projection)
      const dirX = -0.7; // Normalized direction x component
      const dirY = -0.7; // Normalized direction y component
      const offset = h * scale;
      return new Vector2(v.x + dirX * offset, v.y + dirY * offset);
    });

    // Build sides as quads
    const sides: Array<{ avgDist: number; vertices: Vector2[] }> = [];

    for (let i = 0; i < footprint.length; i++) {
      const next = (i + 1) % footprint.length;

      // Quad: [lot[i], lot[next], roof[next], roof[i]]
      const vertices = [footprint[i], footprint[next], roof[next], roof[i]];

      // Average distance from center for z-ordering
      const centerX = (footprint[i].x + footprint[next].x) / 2;
      const centerY = (footprint[i].y + footprint[next].y) / 2;
      const avgDist = Math.sqrt(centerX * centerX + centerY * centerY);

      sides.push({ avgDist, vertices });
    }

    // Sort by distance (farthest first for correct z-order)
    sides.sort((a, b) => b.avgDist - a.avgDist);

    // Draw sides with side color (darker than fill)
    const sideColor = this.scheme.buildingSideColour ?? this.scheme.buildingColour;
    if (!sideColor) return;

    this.canvas.setFillStyle(sideColor);

    for (const side of sides) {
      this.canvas.beginPath();
      this.canvas.moveTo(side.vertices[0]);
      this.canvas.lineTo(side.vertices[1]);
      this.canvas.lineTo(side.vertices[2]);
      this.canvas.lineTo(side.vertices[3]);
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
    this.canvas.ctx.strokeRect(
      frameWidth / 2,
      frameWidth / 2,
      this.canvas.width - frameWidth,
      this.canvas.height - frameWidth,
    );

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
    return points.map(p => this.controller.worldToScreen(p));
  }

  /**
   * Get the current color scheme (with defaults applied).
   */
  getColourScheme(): ColourScheme {
    return this.scheme;
  }
}
