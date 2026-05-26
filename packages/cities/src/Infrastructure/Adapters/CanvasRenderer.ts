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
 * 8. Building shadows (when sunElevation > 0)
 * 9. Buildings
 * 10. Building sides (pseudo-3D, when zoom >= 2.5)
 *
 * @see MapGenerator/src/ts/ui/style.ts (DefaultStyle)
 */

import { Vector2 } from 'three';
import { DomainController } from './DomainController';
import { CanvasWrapper } from './CanvasWrapper';
import type { ColourScheme, Building } from '../../Domain/Entities';
import { applyDefaults } from '../../Domain/Entities';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';

/**
 * Sun parameters for shadow calculation
 */
export interface SunParams {
  /** Azimuth angle in degrees (0=North, 90=East, 180=South, 270=West) */
  angle: number;
  /** Elevation angle in degrees (0=horizon, 90=zenith) */
  elevation: number;
}

/**
 * Renderer for 2D map visualization with optional pseudo-3D buildings.
 */
export class CanvasRenderer {
  private readonly controller: DomainController;
  private readonly canvas: CanvasWrapper;
  private readonly scheme: ColourScheme;
  private sunParams: SunParams;

  constructor(
    controller: DomainController,
    canvas: CanvasWrapper,
    colourScheme: ColourScheme,
    sunParams?: SunParams,
  ) {
    this.controller = controller;
    this.canvas = canvas;
    // Apply default cascade to ensure all colors are defined
    this.scheme = applyDefaults(colourScheme);
    this.sunParams = sunParams ?? { angle: 225, elevation: 45 };
  }

  /**
   * Update sun parameters (triggers re-render if needed)
   */
  setSunParams(params: SunParams): void {
    this.sunParams = params;
  }

  // ============================================================================
  // Main Render Method
  // ============================================================================

  /**
   * Render a complete map to the canvas.
   *
   * @param data - Generated map data (roads, sea, parks, river)
   * @param buildings - Array of building entities
   * @param hoveredId - ID of hovered building (subtle highlight)
   * @param selectedId - ID of selected building (strong highlight)
   */
  draw(
    data: GeneratedMapData,
    buildings: Building[],
    hoveredId?: string | null,
    selectedId?: string | null,
  ): void {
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

    // 7b. Road markings (center lines, lane dashes — visible at high zoom)
    if (zoom >= 4) {
      this.drawRoadMarkings(data, zoom);
    }

    // 8. Buildings (always visible)
    this.drawBuildings(buildings, zoom, hoveredId, selectedId);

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

  /**
   * Draw road markings (center lines, lane dashes).
   * Only visible at zoom >= 4 to avoid visual clutter at low zoom.
   *
   * - Main roads: yellow double center line (dashed)
   * - Major roads: white dashed center line
   */
  private drawRoadMarkings(data: GeneratedMapData, zoom: number): void {
    const dashLen = Math.max(4, 8 * zoom);

    // Main roads — yellow center line
    if (data.roads.main.length > 0) {
      this.canvas.setStrokeStyle('#ccaa00');
      this.canvas.setLineWidth(2 * zoom);
      this.canvas.setLineDash([dashLen, dashLen * 0.5]);
      for (const road of data.roads.main) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Major roads — white dashed center line
    if (data.roads.major.length > 0) {
      this.canvas.setStrokeStyle('rgba(255,255,255,0.6)');
      this.canvas.setLineWidth(1.5 * zoom);
      this.canvas.setLineDash([dashLen * 0.6, dashLen * 0.4]);
      for (const road of data.roads.major) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Coastline roads (treated as main roads for markings)
    if (data.coastlineRoads.length > 0) {
      this.canvas.setStrokeStyle('#ccaa00');
      this.canvas.setLineWidth(2 * zoom);
      this.canvas.setLineDash([dashLen, dashLen * 0.5]);
      for (const road of data.coastlineRoads) {
        this.canvas.drawPolyline(this.toScreen(road));
      }
    }

    // Reset to solid line
    this.canvas.resetLineDash();
  }

  // ============================================================================
  // Building Rendering
  // ============================================================================

  /**
   * Draw buildings with optional pseudo-3D effect and hover/selection highlight.
   */
  private drawBuildings(
    buildings: Building[],
    zoom: number,
    hoveredId?: string | null,
    selectedId?: string | null,
  ): void {
    const scheme = this.scheme;

    // Draw shadows first (if sun is above horizon)
    if (this.sunParams.elevation > 0) {
      for (const building of buildings) {
        const screenFootprint = this.toScreen(building.footprint);
        this.drawBuildingShadow(screenFootprint, building.height, zoom);
      }
    }

    for (const building of buildings) {
      const screenFootprint = this.toScreen(building.footprint);

      // Pseudo-3D sides (when zoom >= 2.5)
      if (zoom >= 2.5 && scheme.buildingSideColour) {
        this.drawBuildingSides(screenFootprint, building.height, zoom);
      }
    }

    // Draw building fills (after sides for correct z-order)
    this.canvas.setLineWidth(1);
    const baseColor = scheme.buildingColour ?? scheme.bgColour;

    // Pre-compute contrast stroke colors based on base building luminance
    const baseRgb = baseColor.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    const baseR = baseRgb ? parseInt(baseRgb[1], 16) : 128;
    const baseG = baseRgb ? parseInt(baseRgb[2], 16) : 128;
    const baseB = baseRgb ? parseInt(baseRgb[3], 16) : 128;
    const baseLum = CanvasRenderer.relativeLuminance(baseR, baseG, baseB);
    const contrastStroke = baseLum > 0.35 ? '#000000' : '#ffffff';
    const contrastStrokeAlpha = baseLum > 0.35 ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.8)';

    for (const building of buildings) {
      const screenFootprint = this.toScreen(building.footprint);

      // Highlight hovered/selected buildings
      const isSelected = building.id === selectedId;
      const isHovered = building.id === hoveredId;
      const fillColor = isSelected
        ? CanvasRenderer.highlightColor(baseColor, 0.4)
        : isHovered
          ? CanvasRenderer.highlightColor(baseColor, 0.22)
          : baseColor;

      this.canvas.setFillStyle(fillColor);
      this.canvas.drawPolygon(screenFootprint);

      // Building stroke (outline)
      if (scheme.buildingStroke) {
        this.canvas.setStrokeStyle(scheme.buildingStroke);
        this.canvas.setLineWidth(1);
        this.canvas.drawPolygon(screenFootprint, false, true);
      }

      // Additional highlight stroke for hovered/selected — contrast-aware
      if (isSelected) {
        this.canvas.setStrokeStyle(contrastStroke);
        this.canvas.setLineWidth(2.5);
        this.canvas.drawPolygon(screenFootprint, false, true);
      } else if (isHovered) {
        this.canvas.setStrokeStyle(contrastStrokeAlpha);
        this.canvas.setLineWidth(2);
        this.canvas.drawPolygon(screenFootprint, false, true);
      }
    }
  }

  /**
   * Compute relative luminance from sRGB components (0–255).
   * Per WCAG 2.1 spec — used to decide whether to darken or lighten on hover/select.
   */
  static relativeLuminance(r: number, g: number, b: number): number {
    const toLinear = (c: number): number => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  }

  /**
   * Highlight a hex color with contrast-aware adjustment.
   *
   * Light colors (luminance > 0.35) are darkened toward black.
   * Dark colors (luminance ≤ 0.35) are lightened toward white.
   *
   * @param hex - CSS hex color string (#rrggbb)
   * @param amount - 0..1 blend strength
   */
  static highlightColor(hex: string, amount: number): string {
    const m = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (!m) return hex;
    const r = parseInt(m[1], 16);
    const g = parseInt(m[2], 16);
    const b = parseInt(m[3], 16);
    const lum = CanvasRenderer.relativeLuminance(r, g, b);
    if (lum > 0.35) {
      // Light color: darken toward black
      return `rgb(${Math.round(r * (1 - amount))},${Math.round(g * (1 - amount))},${Math.round(b * (1 - amount))})`;
    }
    // Dark color: lighten toward white
    return `rgb(${Math.round(r + (255 - r) * amount)},${Math.round(g + (255 - g) * amount)},${Math.round(b + (255 - b) * amount)})`;
  }

  /**
   * Draw pseudo-3D building sides.
   * Uses perspective projection to create depth effect.
   * Direction is derived from sun position.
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

    // Calculate direction from sun angle
    const rad = (this.sunParams.angle * Math.PI) / 180;
    // Sun direction: 0° = North, 90° = East, 180° = South, 270° = West
    // Screen coordinates: North = -Y, East = +X
    // So angle 0 (North) maps to dirY = -1, angle 90 (East) maps to dirX = 1
    const dirX = Math.sin(rad); // East component
    const dirY = -Math.cos(rad); // North component (negative Y in screen space)

    // Perspective parameters (from original MapGenerator)
    const d = 1000 / zoom; // "Camera" distance from viewport
    const h = height * 0.3; // Scaled height for screen
    const scale = d / (d - h); // Perspective scale factor

    // Project each vertex upward
    const roof: Vector2[] = footprint.map(v => {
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

  /**
   * Draw building shadow projected from sun direction.
   *
   * Uses the convex hull of (footprint ∪ displaced footprint) to produce
   * a clean, gap-free shadow even for dense building clusters.
   *
   * @param footprint - Screen-space building footprint
   * @param height - Building height in world units
   * @param zoom - Current zoom level
   */
  private drawBuildingShadow(footprint: Vector2[], height: number, zoom: number): void {
    if (footprint.length < 3) return;

    const { angle, elevation } = this.sunParams;

    // Elevation factor: 0 = horizon (max shadow), 90 = zenith (no shadow)
    const elevFactor = 1 - elevation / 90;

    // Shadow offset proportional to building height
    const shadowLength = height * 0.5 * elevFactor * Math.min(zoom, 3);

    // Direction: opposite to sun direction
    const rad = (angle * Math.PI) / 180;
    const dirX = -Math.sin(rad);
    const dirY = Math.cos(rad); // Screen Y is inverted

    const shadowPolygon = footprint.map(
      v => new Vector2(v.x + dirX * shadowLength, v.y + dirY * shadowLength),
    );

    // Convex hull of all points produces a clean, gap-free shadow shape
    const hull = CanvasRenderer.convexHull([...footprint, ...shadowPolygon]);
    if (hull.length < 3) return;

    this.canvas.setFillStyle('rgba(0, 0, 0, 0.15)');
    this.canvas.beginPath();
    this.canvas.moveTo(hull[0]);
    for (let i = 1; i < hull.length; i++) {
      this.canvas.lineTo(hull[i]);
    }
    this.canvas.closePath();
    this.canvas.fill();
  }

  /**
   * Compute the convex hull of a set of 2D points using the Monotone Chain algorithm.
   * Returns points in counter-clockwise order.
   *
   * @param points - Input points
   * @returns Convex hull vertices
   */
  private static convexHull(points: Vector2[]): Vector2[] {
    if (points.length < 3) return points;

    const sorted = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

    const cross = (O: Vector2, A: Vector2, B: Vector2): number =>
      (A.x - O.x) * (B.y - O.y) - (A.y - O.y) * (B.x - O.x);

    const lower: Vector2[] = [];
    for (const p of sorted) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        lower.pop();
      }
      lower.push(p);
    }

    const upper: Vector2[] = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      const p = sorted[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        upper.pop();
      }
      upper.push(p);
    }

    upper.pop();
    lower.pop();
    return lower.concat(upper);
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
