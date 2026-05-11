/**
 * PolygonUtil - Polygon geometry operations
 *
 * Uses jsts for buffer operations and polyk for slicing.
 *
 * @see MapGenerator/src/ts/impl/polygon_util.ts
 * @see ACTION_PLAN.md - Fase 4
 */

// jsts doesn't have proper ESM exports — import from dist directly
// @ts-expect-error — jsts UMD bundle, no module-level type declarations
import jsts from 'jsts/dist/jsts.min.js';
import * as PolyK from 'polyk';
import { Vector2 } from 'three';

/**
 * Utility class for polygon operations
 */
export class PolygonUtil {
  private static _geometryFactory: jsts.geom.GeometryFactory | null = null;

  private static getGeometryFactory(): jsts.geom.GeometryFactory {
    if (!this._geometryFactory) {
      this._geometryFactory = new jsts.geom.GeometryFactory();
    }
    return this._geometryFactory;
  }

  /**
   * Slice rectangle by line, return smallest polygon
   */
  static sliceRectangle(
    origin: Vector2,
    worldDimensions: Vector2,
    p1: Vector2,
    p2: Vector2,
  ): Vector2[] {
    const rectangle = [
      origin.x,
      origin.y,
      origin.x + worldDimensions.x,
      origin.y,
      origin.x + worldDimensions.x,
      origin.y + worldDimensions.y,
      origin.x,
      origin.y + worldDimensions.y,
    ];

    const sliced = PolyK.Slice(rectangle, p1.x, p1.y, p2.x, p2.y).map(p =>
      PolygonUtil.polygonArrayToPolygon(p),
    );

    if (sliced.length === 0) return [];

    const minArea = PolygonUtil.calcPolygonArea(sliced[0]);
    if (sliced.length > 1 && PolygonUtil.calcPolygonArea(sliced[1]) < minArea) {
      return sliced[1];
    }

    return sliced[0];
  }

  /**
   * Create sea polygon from line intersection
   */
  static lineRectanglePolygonIntersection(
    origin: Vector2,
    worldDimensions: Vector2,
    line: Vector2[],
  ): Vector2[] {
    // Filter NaN/Inf before any JSTS operation
    const clean = line.filter(v => isFinite(v.x) && isFinite(v.y));
    if (clean.length < 2) return [];
    line = clean;

    const jstsLine = PolygonUtil.lineToJts(line);
    const bounds = [
      origin,
      new Vector2(origin.x + worldDimensions.x, origin.y),
      new Vector2(origin.x + worldDimensions.x, origin.y + worldDimensions.y),
      new Vector2(origin.x, origin.y + worldDimensions.y),
    ];

    const boundingPoly = PolygonUtil.polygonToJts(bounds);
    const union = boundingPoly.getExteriorRing().union(jstsLine);

    const polygonizer = new jsts.operation.polygonize.Polygonizer();
    polygonizer.add(union);

    const polygons = polygonizer.getPolygons();

    let smallestArea = Infinity;
    let smallestPoly: jsts.geom.Polygon | null = null;

    for (let i = polygons.iterator(); i.hasNext(); ) {
      const polygon = i.next();
      const area = polygon.getArea();
      if (area < smallestArea) {
        smallestArea = area;
        smallestPoly = polygon;
      }
    }

    if (!smallestPoly) return [];

    return smallestPoly
      .getCoordinates()
      .map((c: { x: number; y: number }) => new Vector2(c.x, c.y));
  }

  /**
   * Calculate polygon area using shoelace formula
   */
  static calcPolygonArea(polygon: Vector2[]): number {
    let total = 0;

    for (let i = 0; i < polygon.length; i++) {
      const addX = polygon[i].x;
      const addY = polygon[i === polygon.length - 1 ? 0 : i + 1].y;
      const subX = polygon[i === polygon.length - 1 ? 0 : i + 1].x;
      const subY = polygon[i].y;

      total += addX * addY * 0.5;
      total -= subX * subY * 0.5;
    }

    return Math.abs(total);
  }

  /**
   * Recursively divide polygon by its longest side
   * @param p - Polygon to divide
   * @param minArea - Minimum lot area (subdivision stops below this)
   * @param random - Random number generator for variation
   * @param maxDepth - Maximum recursion depth (prevents memory explosion)
   * @returns Array of subdivided polygons
   */
  static subdividePolygon(
    p: Vector2[],
    minArea: number,
    random?: () => number,
    maxDepth: number = 4,
  ): Vector2[][] {
    const area = PolygonUtil.calcPolygonArea(p);
    if (area < 0.5 * minArea) {
      return [];
    }

    const divided: Vector2[][] = [];

    let longestSideLength = 0;
    let longestSide: [Vector2, Vector2] = [p[0], p[1]];

    let perimeter = 0;

    for (let i = 0; i < p.length; i++) {
      const sideLength = p[i]
        .clone()
        .sub(p[(i + 1) % p.length])
        .length();
      perimeter += sideLength;

      if (sideLength > longestSideLength) {
        longestSideLength = sideLength;
        longestSide = [p[i], p[(i + 1) % p.length]];
      }
    }

    // Shape index check
    if (area / (perimeter * perimeter) < 0.04) {
      return [];
    }

    // Stop if area is small enough OR max depth reached
    if (area < 2 * minArea || maxDepth <= 0) {
      return [p];
    }

    // Between 0.4 and 0.6
    const deviation = (random?.() ?? Math.random()) * 0.2 + 0.4;

    const averagePoint = longestSide[0].clone().add(longestSide[1]).multiplyScalar(deviation);

    const differenceVector = longestSide[0].clone().sub(longestSide[1]);
    const perpVector = new Vector2(differenceVector.y, -differenceVector.x)
      .normalize()
      .multiplyScalar(100);

    const bisect: [Vector2, Vector2] = [
      averagePoint.clone().add(perpVector),
      averagePoint.clone().sub(perpVector),
    ];

    try {
      const sliced = PolyK.Slice(
        PolygonUtil.polygonToPolygonArray(p),
        bisect[0].x,
        bisect[0].y,
        bisect[1].x,
        bisect[1].y,
      );

      for (const s of sliced) {
        divided.push(
          ...PolygonUtil.subdividePolygon(
            PolygonUtil.polygonArrayToPolygon(s),
            minArea,
            random,
            maxDepth - 1, // Decrement depth
          ),
        );
      }

      return divided;
    } catch {
      return [];
    }
  }

  /**
   * Shrink or expand polygon using jsts buffer
   */
  static resizeGeometry(geometry: Vector2[], spacing: number, isPolygon = true): Vector2[] {
    // Guard: JSTS requires valid geometry
    if (geometry.length < 2) return [];
    if (isPolygon && geometry.length < 3) return [];

    try {
      const jstsGeometry = isPolygon
        ? PolygonUtil.polygonToJts(geometry)
        : PolygonUtil.lineToJts(geometry);

      const resized = jstsGeometry.buffer(
        spacing,
        8,
        jsts.operation.buffer.BufferParameters.CAP_FLAT,
      );

      if (!resized.isSimple()) {
        return [];
      }

      return resized.getCoordinates().map((c: { x: number; y: number }) => new Vector2(c.x, c.y));
    } catch {
      return [];
    }
  }

  /**
   * Get centroid of polygon
   */
  static averagePoint(polygon: Vector2[]): Vector2 {
    if (polygon.length === 0) return new Vector2(0, 0);

    const sum = new Vector2(0, 0);
    for (const v of polygon) {
      sum.add(v);
    }
    return sum.divideScalar(polygon.length);
  }

  /**
   * Check if point is inside polygon using ray casting
   */
  static insidePolygon(point: Vector2, polygon: Vector2[]): boolean {
    if (polygon.length === 0) return false;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x,
        yi = polygon[i].y;
      const xj = polygon[j].x,
        yj = polygon[j].y;

      const intersect =
        yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

      if (intersect) inside = !inside;
    }

    return inside;
  }

  /**
   * Check if point is inside rectangle
   */
  static pointInRectangle(point: Vector2, origin: Vector2, dimensions: Vector2): boolean {
    return (
      point.x >= origin.x &&
      point.y >= origin.y &&
      point.x <= dimensions.x &&
      point.y <= dimensions.y
    );
  }

  /**
   * Convert line to JSTS LineString, filtering out NaN/Infinite coordinates.
   * NaN can appear when extendStreamline encounters two identical consecutive points
   * (setLength(n) on a zero-length vector returns NaN).
   */
  private static lineToJts(line: Vector2[]): jsts.geom.LineString {
    const clean = line.filter(v => isFinite(v.x) && isFinite(v.y));
    if (clean.length < 2) {
      // Return a degenerate LineString that JSTS can still handle without throwing
      const fallback = line.filter(v => !isNaN(v.x) && !isNaN(v.y));
      const coords = (fallback.length >= 2 ? fallback : [new Vector2(0, 0), new Vector2(0, 0)]).map(
        v => new jsts.geom.Coordinate(v.x, v.y),
      );
      return PolygonUtil.getGeometryFactory().createLineString(coords);
    }
    const coords = clean.map(v => new jsts.geom.Coordinate(v.x, v.y));
    return PolygonUtil.getGeometryFactory().createLineString(coords);
  }

  /**
   * Convert polygon to JSTS Polygon
   */
  private static polygonToJts(polygon: Vector2[]): jsts.geom.Polygon {
    const geoInput = polygon.map(v => new jsts.geom.Coordinate(v.x, v.y));
    geoInput.push(geoInput[0]); // Close the ring
    return PolygonUtil.getGeometryFactory().createPolygon(
      PolygonUtil.getGeometryFactory().createLinearRing(geoInput),
      [],
    );
  }

  /**
   * Convert polygon to flat array [x, y, x, y, ...]
   */
  private static polygonToPolygonArray(p: Vector2[]): number[] {
    const out: number[] = [];
    for (const v of p) {
      out.push(v.x, v.y);
    }
    return out;
  }

  /**
   * Convert flat array to polygon
   */
  private static polygonArrayToPolygon(p: number[]): Vector2[] {
    const out: Vector2[] = [];
    for (let i = 0; i < p.length / 2; i++) {
      out.push(new Vector2(p[2 * i], p[2 * i + 1]));
    }
    return out;
  }
}
