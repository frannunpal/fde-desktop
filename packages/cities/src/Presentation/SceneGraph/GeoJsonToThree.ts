/**
 * GeoJsonToThree — Converts GeoJSON features to three.js geometries
 *
 * Pure functions, no three.js imports for types (uses inline Object3D).
 */
import * as THREE from 'three';

/**
 * Convert a GeoJSON Polygon (coords: array of rings) to THREE.ShapeGeometry
 * The outer ring becomes the shape, inner rings become holes.
 */
export function polygonToShapeGeometry(coordinates: number[][][]): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const outerRing = coordinates[0];
  if (!outerRing || outerRing.length < 3) return new THREE.ShapeGeometry(new THREE.Shape());

  // Guard: skip rings with NaN / Infinity coordinates
  for (const coord of outerRing) {
    if (!isFinite(coord[0]) || !isFinite(coord[1])) {
      return new THREE.ShapeGeometry(new THREE.Shape());
    }
  }

  // Move to first point
  shape.moveTo(outerRing[0][0], -outerRing[0][1]);

  // Draw lines to rest of outer ring
  for (let i = 1; i < outerRing.length; i++) {
    shape.lineTo(outerRing[i][0], -outerRing[i][1]);
  }

  shape.closePath();

  // Add holes (inner rings)
  for (let r = 1; r < coordinates.length; r++) {
    const hole = coordinates[r];
    if (hole.length < 3) continue;
    const path = new THREE.Path();
    path.moveTo(hole[0][0], -hole[0][1]);
    for (let i = 1; i < hole.length; i++) {
      path.lineTo(hole[i][0], -hole[i][1]);
    }
    shape.holes.push(path);
  }

  return new THREE.ShapeGeometry(shape);
}

/**
 * Convert a GeoJSON MultiPolygon or array of polygons to multiple ShapeGeometries
 */
export function multiPolygonToShapeGeometries(coordinates: number[][][][]): THREE.ShapeGeometry[] {
  return coordinates.map(poly => polygonToShapeGeometry(poly));
}

/**
 * Convert a GeoJSON Polygon to extruded geometry (for buildings)
 */
export function polygonToExtrudeGeometry(
  coordinates: number[][][],
  height: number,
  baseHeight: number = 0,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const outerRing = coordinates[0];
  if (!outerRing || outerRing.length < 3)
    return new THREE.ExtrudeGeometry(new THREE.Shape(), { depth: 1 });

  // Guard: skip rings with NaN / Infinity coordinates
  for (const coord of outerRing) {
    if (!isFinite(coord[0]) || !isFinite(coord[1])) {
      return new THREE.ExtrudeGeometry(new THREE.Shape(), { depth: 1 });
    }
  }

  shape.moveTo(outerRing[0][0], -outerRing[0][1]);
  for (let i = 1; i < outerRing.length; i++) {
    shape.lineTo(outerRing[i][0], -outerRing[i][1]);
  }
  shape.closePath();

  for (let r = 1; r < coordinates.length; r++) {
    const hole = coordinates[r];
    if (hole.length < 3) continue;
    const path = new THREE.Path();
    path.moveTo(hole[0][0], -hole[0][1]);
    for (let i = 1; i < hole.length; i++) {
      path.lineTo(hole[i][0], -hole[i][1]);
    }
    shape.holes.push(path);
  }

  const depth = Math.max(1, height - baseHeight);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
}

/**
 * Convert GeoJSON LineString coordinates to BufferGeometry (for roads)
 */
export function lineStringToBufferGeometry(coordinates: number[][]): THREE.BufferGeometry {
  const vertices: number[] = [];
  for (const coord of coordinates) {
    vertices.push(coord[0], 0, -coord[1]); // Y-up → Z-up: negate Y
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

  // Build indices for line segments (separate segments, not continuous polyline)
  const indices: number[] = [];
  for (let i = 0; i < vertices.length / 3 - 1; i++) {
    indices.push(i, i + 1);
  }
  geometry.setIndex(indices);

  return geometry;
}

/**
 * Convert GeoJSON coordinates array to a flat BufferGeometry outline
 * Used for building footprints
 */
export function coordinatesToLineGeometry(coords: number[][]): THREE.BufferGeometry {
  const vertices: number[] = [];
  for (const coord of coords) {
    vertices.push(coord[0], 0, -coord[1]);
  }
  // Close the ring
  if (coords.length > 0) {
    vertices.push(coords[0][0], 0, -coords[0][1]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return geometry;
}

/**
 * Parse color from hex or rgb string to THREE.Color
 */
export function parseColor(color: string): THREE.Color {
  return new THREE.Color(color);
}
