/**
 * GeometryFactory - Three.js BufferGeometry adapter
 *
 * Converts domain geometry parameters into Three.js BufferGeometry.
 * This adapter is the ONLY place where Three.js geometry is created.
 *
 * CRITICAL: This factory receives coordinates already in World Space Y-up
 * from SceneCoordinator. NO rotations or mirrors are applied here.
 *
 * @see PLAN-3D-Refinado.md - FASE 2: Infrastructure
 */

import { BufferGeometry, Float32BufferAttribute, Vector2, Vector3 } from 'three';

/**
 * ShapeGeometry for 2D terrain polygons (ground, parks, sea, river)
 *
 * Creates a flat geometry from a polygon, optionally with a z-fighting offset.
 * The geometry is created directly in World Space Y-up (no rotation needed).
 *
 * @param polygon - Polygon vertices in 2D (canvas coordinates)
 * @param coordinator - SceneCoordinator for coordinate transformation
 * @param elevation - Base elevation (Y coordinate)
 * @param zLevel - Z-fighting offset
 */
export function createTerrainGeometry(
  polygon: Vector2[],
  elevation: number = 0,
  zLevel: number = 0,
): BufferGeometry {
  if (polygon.length < 3) {
    throw new Error('Terrain polygon must have at least 3 vertices');
  }

  const geometry = new BufferGeometry();

  // Triangulate the polygon using earcut algorithm (via Shape)
  // For now, we'll use a simple fan triangulation
  // TODO: Use proper triangulation (earcut) for complex polygons
  const vertices: number[] = [];
  const indices: number[] = [];

  // Create vertices (x, y, z)
  // Y is up, so elevation goes to Y
  const finalY = elevation + zLevel;

  for (const point of polygon) {
    vertices.push(point.x, finalY, -point.y); // canvas Y → world Z (negated)
  }

  // Simple fan triangulation from first vertex
  // This works for convex polygons; use earcut for concave
  for (let i = 1; i < polygon.length - 1; i++) {
    indices.push(0, i, i + 1);
  }

  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Create terrain geometry from pre-transformed world coordinates
 *
 * This is the preferred method - coordinates are already in World Space.
 *
 * @param worldPolygon - Polygon vertices in world coordinates (Y-up)
 * @param _elevation - Elevation offset (unused, kept for API compatibility)
 */
export function createTerrainGeometryFromWorld(
  worldPolygon: Vector3[],
  _elevation: number = 0,
): BufferGeometry {
  if (worldPolygon.length < 3) {
    throw new Error('World polygon must have at least 3 vertices');
  }

  const geometry = new BufferGeometry();
  const vertices: number[] = [];
  const indices: number[] = [];

  // Use world coordinates directly (Y-up already applied)
  for (const point of worldPolygon) {
    vertices.push(point.x, point.y, point.z);
  }

  // Fan triangulation (for convex polygons)
  for (let i = 1; i < worldPolygon.length - 1; i++) {
    indices.push(0, i, i + 1);
  }

  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Building geometry parameters
 */
export interface BuildingGeometryParams {
  /** Building footprint in canvas coordinates */
  footprint: Vector2[];
  /** Building height in meters */
  height: number;
  /** Base elevation (z-level offset) */
  elevation: number;
  /** World-space center position */
  centerWorld: Vector3;
}

/**
 * Create extruded building geometry
 *
 * Creates a box geometry from footprint and height.
 * The geometry is created in World Space Y-up centered at origin,
 * then positioned by the instance matrix in Three.js.
 */
export function createBuildingGeometry(footprint: Vector2[], height: number): BufferGeometry {
  if (footprint.length < 3) {
    throw new Error('Building footprint must have at least 3 vertices');
  }

  // Calculate bounding box
  let minX = Infinity,
    maxX = -Infinity;
  let minY = Infinity,
    maxY = -Infinity;

  for (const point of footprint) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }

  const width = maxX - minX;
  const depth = maxY - minY;

  // Create a simple box geometry
  // The geometry is centered at origin, positioned by instance matrix
  const geometry = new BufferGeometry();

  // Box vertices (centered at origin, Y-up)
  const halfWidth = width / 2;
  const halfDepth = depth / 2;

  // 8 corners of the box
  const vertices = [
    // Bottom face (y = 0)
    -halfWidth,
    0,
    -halfDepth, // 0
    halfWidth,
    0,
    -halfDepth, // 1
    halfWidth,
    0,
    halfDepth, // 2
    -halfWidth,
    0,
    halfDepth, // 3
    // Top face (y = height)
    -halfWidth,
    height,
    -halfDepth, // 4
    halfWidth,
    height,
    -halfDepth, // 5
    halfWidth,
    height,
    halfDepth, // 6
    -halfWidth,
    height,
    halfDepth, // 7
  ];

  // Indices for the 6 faces
  const indices = [
    // Bottom face (not visible, but needed for complete geometry)
    0, 1, 2, 0, 2, 3,
    // Top face (not visible)
    4, 6, 5, 4, 7, 6,
    // Front face (z = halfDepth)
    0, 4, 5, 0, 5, 1,
    // Back face (z = -halfDepth)
    2, 6, 7, 2, 7, 3,
    // Left face (x = -halfWidth)
    0, 3, 7, 0, 7, 4,
    // Right face (x = halfWidth)
    1, 5, 6, 1, 6, 2,
  ];

  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Road ribbon parameters
 */
export interface RoadRibbonParams {
  /** Polyline points in canvas coordinates */
  polyline: Vector2[];
  /** Road width in world units */
  width: number;
  /** Elevation (Y coordinate) */
  elevation: number;
  /** Z-fighting offset */
  zLevel: number;
}

/**
 * Road geometry parameters (for GeometryFactory)
 */
export interface RoadGeometryParams {
  /** World-space vertices (pairs of vertices per segment) */
  vertices: Float32Array;
  /** Indices for triangle drawing */
  indices: Uint32Array;
  /** Number of vertices */
  vertexCount: number;
}

/**
 * Create road ribbon geometry
 *
 * Creates a flat ribbon geometry from a polyline.
 * The ribbon is centered on the polyline with the given width.
 *
 * @param polyline - Center line of the road
 * @param width - Road width
 * @param elevation - Base elevation (Y)
 * @param zLevel - Z-fighting offset
 */
export function createRoadRibbonGeometry(
  polyline: Vector2[],
  width: number,
  elevation: number = 0,
  zLevel: number = 0,
): BufferGeometry {
  if (polyline.length < 2) {
    throw new Error('Road polyline must have at least 2 points');
  }

  const finalY = elevation + zLevel;
  const halfWidth = width / 2;

  const vertices: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < polyline.length; i++) {
    const current = polyline[i];
    const prev = i > 0 ? polyline[i - 1] : null;
    const next = i < polyline.length - 1 ? polyline[i + 1] : null;

    // Calculate perpendicular direction for this segment
    let perpX = 0,
      perpY = 0;

    if (prev === null && next !== null) {
      // First point: use direction to next
      const dx = next.x - current.x;
      const dy = next.y - current.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 0) {
        perpX = -dy / len;
        perpY = dx / len;
      }
    } else if (next === null && prev !== null) {
      // Last point: use direction from prev
      const dx = current.x - prev.x;
      const dy = current.y - prev.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 0) {
        perpX = -dy / len;
        perpY = dx / len;
      }
    } else if (prev !== null && next !== null) {
      // Middle point: average of both directions
      const dx1 = current.x - prev.x;
      const dy1 = current.y - prev.y;
      const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);

      const dx2 = next.x - current.x;
      const dy2 = next.y - current.y;
      const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

      if (len1 > 0 && len2 > 0) {
        const perpX1 = -dy1 / len1;
        const perpY1 = dx1 / len1;
        const perpX2 = -dy2 / len2;
        const perpY2 = dx2 / len2;

        // Average and normalize
        const avgX = perpX1 + perpX2;
        const avgY = perpY1 + perpY2;
        const avgLen = Math.sqrt(avgX * avgX + avgY * avgY);
        if (avgLen > 0) {
          perpX = avgX / avgLen;
          perpY = avgY / avgLen;
        }
      }
    }

    // Two vertices per point (left and right edge of ribbon)
    // Convert canvas coords to world space:
    // worldX = canvasX, worldZ = -canvasY
    const leftX = current.x + perpX * halfWidth;
    const leftZ = -(current.y + perpY * halfWidth);
    const rightX = current.x - perpX * halfWidth;
    const rightZ = -(current.y - perpY * halfWidth);

    vertices.push(leftX, finalY, leftZ);
    vertices.push(rightX, finalY, rightZ);
  }

  // Create triangle indices
  for (let i = 0; i < polyline.length - 1; i++) {
    const baseIndex = i * 2;
    // Two triangles per segment
    indices.push(
      baseIndex,
      baseIndex + 1,
      baseIndex + 2,
      baseIndex + 1,
      baseIndex + 3,
      baseIndex + 2,
    );
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Create multiple road ribbon geometries grouped by road type
 */
export function createRoadGeometries(
  roads: {
    main: Vector2[][];
    major: Vector2[][];
    minor: Vector2[][];
  },
  widthByType: { main: number; major: number; minor: number },
  elevation: number,
  zLevels: { mainRoads: number; majorRoads: number; minorRoads: number },
): {
  main: BufferGeometry[];
  major: BufferGeometry[];
  minor: BufferGeometry[];
} {
  const createRibbons = (polylines: Vector2[][], width: number, zLevel: number) =>
    polylines.map(polyline => createRoadRibbonGeometry(polyline, width, elevation, zLevel));

  return {
    main: createRibbons(roads.main, widthByType.main, zLevels.mainRoads),
    major: createRibbons(roads.major, widthByType.major, zLevels.majorRoads),
    minor: createRibbons(roads.minor, widthByType.minor, zLevels.minorRoads),
  };
}
