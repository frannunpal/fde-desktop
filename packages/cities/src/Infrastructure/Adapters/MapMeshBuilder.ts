/**
 * MapMeshBuilder - 3D terrain geometry constructor for Three.js
 *
 * Builds BufferGeometry meshes for roads, sea, river, and parks.
 * All terrain elements are flat (2D extruded to 3D plane) at different Y elevations
 * to prevent z-fighting.
 *
 * Z-fighting prevention (Y elevations):
 * - Ground: 0.000
 * - Parks: 0.003
 * - Sea: 0.005
 * - River: 0.008
 * - Roads: 0.010
 */

import { BufferGeometry, Shape, ShapeGeometry, Vector2, BufferAttribute } from 'three';

/**
 * Builder for 3D terrain meshes.
 */
export class MapMeshBuilder {
  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Build flat road geometry from path segments.
   *
   * Each segment is a polyline (Vector2[]). Creates quads along the path
   * at the specified Y elevation.
   *
   * Roads are rendered as flat ribbons with the given width.
   *
   * @param segments - Array of polylines, each polyline is an array of Vector2 points
   * @param width - Road width in world units
   * @param y - Y elevation (default 0.01 for roads)
   * @returns BufferGeometry for the road mesh
   */
  buildRoadMesh(segments: Vector2[][], width: number, y: number = 0.01): BufferGeometry {
    const validSegments = segments.filter(seg => seg.length >= 2);

    if (validSegments.length === 0) {
      return this.createEmptyGeometry();
    }

    const vertices: number[] = [];
    const indices: number[] = [];
    let vertexIndex = 0;

    for (const segment of validSegments) {
      // Skip segments that are too short
      if (segment.length < 2) continue;

      // Build quads along the path
      for (let i = 0; i < segment.length - 1; i++) {
        const p0 = segment[i];
        const p1 = segment[i + 1];

        // Direction of segment
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.sqrt(dx * dx + dy * dy);

        // Skip near-zero length segments
        if (len < 0.001) continue;

        // Normalized direction
        const ndx = dx / len;
        const ndy = dy / len;

        // Perpendicular (for width)
        const halfWidth = width / 2;
        const perpX = -ndy * halfWidth;
        const perpY = ndx * halfWidth;

        // Four corners of quad — XY = map plane, Z = elevation
        // World coords: (p0.x + perpX, p0.y + perpY), etc.
        const v0x = p0.x + perpX;
        const v0y = p0.y + perpY;
        const v1x = p0.x - perpX;
        const v1y = p0.y - perpY;
        const v2x = p1.x + perpX;
        const v2y = p1.y + perpY;
        const v3x = p1.x - perpX;
        const v3y = p1.y - perpY;

        // Quad as two triangles — (x, y_map, z_elevation)
        // Triangle 1: v0, v1, v2
        vertices.push(v0x, v0y, y);
        vertices.push(v1x, v1y, y);
        vertices.push(v2x, v2y, y);
        // Triangle 2: v1, v3, v2
        vertices.push(v1x, v1y, y);
        vertices.push(v3x, v3y, y);
        vertices.push(v2x, v2y, y);

        indices.push(
          vertexIndex,
          vertexIndex + 1,
          vertexIndex + 2,
          vertexIndex + 3,
          vertexIndex + 4,
          vertexIndex + 5,
        );
        vertexIndex += 6;
      }
    }

    if (vertices.length === 0) {
      return this.createEmptyGeometry();
    }

    return this.createGeometryFromVertices(vertices, indices);
  }

  /**
   * Build flat polygon geometry (for sea, parks, etc).
   *
   * Uses ShapeGeometry for triangulation.
   *
   * @param polygon - Closed polygon as array of Vector2 points
   * @param y - Y elevation (default 0)
   * @returns BufferGeometry for the polygon mesh
   */
  buildPolygonMesh(polygon: Vector2[], y: number = 0): BufferGeometry {
    if (polygon.length < 3) {
      return this.createEmptyGeometry();
    }

    try {
      const shape = this.polygonToShape(polygon);
      const geometry = new ShapeGeometry(shape);

      // XY = map plane, Z = elevation — same system as original MapGenerator STL export
      geometry.translate(0, 0, y);

      return geometry;
    } catch {
      // Invalid polygon (self-intersecting, etc.)
      console.warn('[MapMeshBuilder] Invalid polygon, returning empty geometry');
      return this.createEmptyGeometry();
    }
  }

  /**
   * Build river mesh (polygon at y=0.008).
   *
   * @param riverPolygon - River polygon as array of Vector2 points
   * @returns BufferGeometry for the river mesh
   */
  buildRiverMesh(riverPolygon: Vector2[]): BufferGeometry {
    return this.buildPolygonMesh(riverPolygon, 0.008);
  }

  /**
   * Build sea mesh (polygon at y=0.005).
   *
   * @param seaPolygon - Sea polygon as array of Vector2 points
   * @returns BufferGeometry for the sea mesh
   */
  buildSeaMesh(seaPolygon: Vector2[]): BufferGeometry {
    return this.buildPolygonMesh(seaPolygon, 0.005);
  }

  /**
   * Build array of park meshes (each park at y=0.003).
   *
   * @param parks - Array of park polygons
   * @returns Array of BufferGeometry for each valid park
   */
  buildParksMeshes(parks: Vector2[][]): BufferGeometry[] {
    return parks.filter(park => park.length >= 3).map(park => this.buildPolygonMesh(park, 0.003));
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Convert a Vector2 polygon to a Three.js Shape.
   */
  private polygonToShape(points: Vector2[]): Shape {
    const shape = new Shape();

    points.forEach((p, i) => {
      if (i === 0) {
        shape.moveTo(p.x, p.y);
      } else {
        shape.lineTo(p.x, p.y);
      }
    });

    shape.closePath();
    return shape;
  }

  /**
   * Create a BufferGeometry from raw vertices and indices.
   * Validates for NaN values before creating geometry.
   */
  private createGeometryFromVertices(vertices: number[], indices: number[]): BufferGeometry {
    // Validate for NaN/Infinity
    const hasInvalidValues = vertices.some(v => !isFinite(v)) || indices.some(i => !isFinite(i));
    if (hasInvalidValues) {
      console.warn(
        '[MapMeshBuilder] Invalid vertices or indices (NaN/Infinity), returning empty geometry',
      );
      return this.createEmptyGeometry();
    }

    const geometry = new BufferGeometry();
    const positionArray = new Float32Array(vertices);

    geometry.setAttribute('position', new BufferAttribute(positionArray, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  /**
   * Create an empty geometry (placeholder for invalid input).
   */
  private createEmptyGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(0), 3));
    return geometry;
  }
}
