/**
 * Polygon triangulation utilities using Three.js ShapeUtils
 *
 * Three.js ShapeUtils.triangulateShape() implements the earcut algorithm
 * which handles concave polygons correctly (unlike simple fan triangulation).
 *
 * @see https://threejs.org/docs/#api/en/extras/ShapeUtils.triangulateShape
 */

import { ShapeUtils, Vector2 } from 'three';

/**
 * Convert a 2D polygon (Vector2[]) to the flat array format
 * that ShapeUtils.triangulateShape expects. Note: the points must be
 * Vector2 instances (not plain {x,y}) because ShapeUtils calls .equals() on them.
 */
function toContour(polygon: Vector2[]): Vector2[] {
  return polygon.map(p => new Vector2(p.x, p.y));
}

/**
 * Triangulate a 2D polygon (supports concave shapes).
 *
 * @param polygon - Polygon vertices in 2D space
 * @returns Array of triangle indices [i0, i1, i2, i0, i1, i2, ...]
 */
export function triangulatePolygon2D(polygon: Vector2[]): number[] {
  if (polygon.length < 3) return [];
  if (polygon.length === 3) return [0, 1, 2];

  const contour = toContour(polygon);
  // ShapeUtils.triangulateShape returns indices as arrays like [[0,1,2],[0,2,3]]
  return ShapeUtils.triangulateShape(contour, []).flat();
}
