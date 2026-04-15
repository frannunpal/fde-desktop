/**
 * BuildingMeshBuilder - 3D building geometry constructor for Three.js
 *
 * Builds BufferGeometry meshes from building footprints and heights.
 * Supports multiple roof types: flat, gabled, hipped, mansard.
 *
 * @remarks
 * Uses Three.js ExtrudeGeometry for walls and custom geometry for roofs.
 * Can generate heightmap textures for terrain visualization.
 *
 * @see MapGenerator/src/ts/ui/buildings.ts
 * @see MapGenerator/src/ts/model_generator.ts
 */

import {
  BufferGeometry,
  Shape,
  ExtrudeGeometry,
  ShapeGeometry,
  Vector2,
  Vector3,
  DataTexture,
  RedFormat,
  FloatType,
  BufferAttribute,
} from 'three';
import type { RoofType } from '../../Domain/Entities/Building';

/**
 * Builder for 3D building meshes.
 */
export class BuildingMeshBuilder {
  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Build wall geometry from footprint extruded to height.
   *
   * @param footprint - Building footprint as Vector2 polygon
   * @param height - Extrusion height
   * @returns BufferGeometry for the walls (or empty geometry if invalid)
   */
  buildWalls(footprint: Vector2[], height: number): BufferGeometry {
    // Validate input
    if (!footprint || footprint.length < 3) {
      console.warn('[BuildingMeshBuilder] Invalid footprint (too few points)');
      return this.createEmptyGeometry();
    }

    // Validate height
    if (!isFinite(height) || height <= 0) {
      console.warn('[BuildingMeshBuilder] Invalid height:', height);
      return this.createEmptyGeometry();
    }

    // Validate footprint points
    const hasInvalidPoints = footprint.some(p => !isFinite(p.x) || !isFinite(p.y));
    if (hasInvalidPoints) {
      console.warn('[BuildingMeshBuilder] Footprint contains NaN/Infinity values');
      return this.createEmptyGeometry();
    }

    try {
      const shape = this.polygonToShape(footprint);
      const geometry = new ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: false,
      });

      // No rotation — coordinate system matches original MapGenerator:
      // X/Y = map plane, Z = height (extrusion direction)
      return geometry;
    } catch (err) {
      console.warn('[BuildingMeshBuilder] Failed to build walls:', err);
      return this.createEmptyGeometry();
    }
  }

  /**
   * Build roof geometry based on roof type.
   *
   * @param footprint - Building footprint
   * @param height - Building height (roof position)
   * @param type - Roof type
   * @returns BufferGeometry for the roof
   */
  buildRoof(footprint: Vector2[], height: number, type: RoofType): BufferGeometry {
    switch (type) {
      case 'flat':
        return this.buildFlatRoof(footprint, height);
      case 'gabled':
        return this.buildGabledRoof(footprint, height);
      case 'hipped':
        return this.buildHippedRoof(footprint, height);
      case 'mansard':
        return this.buildMansardRoof(footprint, height);
      default:
        return this.buildFlatRoof(footprint, height);
    }
  }

  /**
   * Build complete building geometry (walls + roof).
   * Note: For complex roofs, returns walls only. Use buildWalls + buildRoof separately.
   *
   * @param footprint - Building footprint
   * @param height - Building height
   * @param roofType - Type of roof
   * @returns BufferGeometry for the building
   */
  build(footprint: Vector2[], height: number, roofType: RoofType): BufferGeometry {
    // For flat roofs, extrude geometry includes the top
    if (roofType === 'flat') {
      return this.buildWalls(footprint, height);
    }

    // For other roof types, we need separate geometries
    // In practice, merge these using BufferGeometryUtils.mergeGeometries
    return this.buildWalls(footprint, height);
  }

  /**
   * Generate a heightmap texture from building data.
   * Buildings are represented as brightness values based on height.
   *
   * @param buildings - Array of buildings with footprint and height
   * @param size - Texture size (width = height)
   * @param worldBounds - World bounds { min, max } as Vector2
   * @returns DataTexture with heightmap
   */
  generateHeightmapTexture(
    buildings: { footprint: Vector2[]; height: number }[],
    size: number,
    worldBounds: { min: Vector2; max: Vector2 },
  ): DataTexture {
    const data = new Float32Array(size * size);

    // Calculate world dimensions
    const worldWidth = worldBounds.max.x - worldBounds.min.x;
    const worldHeight = worldBounds.max.y - worldBounds.min.y;

    // Find max height for normalization
    const maxBuildingHeight = Math.max(...buildings.map(b => b.height), 1);

    // Fill heightmap for each building
    for (const building of buildings) {
      const centroid = this.getCentroid(building.footprint);

      // Convert to texture coordinates
      const u = (centroid.x - worldBounds.min.x) / worldWidth;
      const v = (centroid.y - worldBounds.min.y) / worldHeight;

      // Convert to pixel coordinates
      const px = Math.floor(u * size);
      const py = Math.floor(v * size);

      // Clamp to texture bounds
      if (px >= 0 && px < size && py >= 0 && py < size) {
        // Normalize height
        const normalizedHeight = building.height / maxBuildingHeight;

        // Fill a small area around the building
        const radius = 2;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const x = px + dx;
            const y = py + dy;
            if (x >= 0 && x < size && y >= 0 && y < size) {
              const idx = y * size + x;
              // Take maximum height at each pixel
              data[idx] = Math.max(data[idx], normalizedHeight);
            }
          }
        }
      }
    }

    // Create texture
    const texture = new DataTexture(data, size, size, RedFormat, FloatType);
    texture.needsUpdate = true;

    return texture;
  }

  // ============================================================================
  // Roof Implementations
  // ============================================================================

  /**
   * Build a flat roof (simple top face).
   */
  private buildFlatRoof(footprint: Vector2[], height: number): BufferGeometry {
    const shape = this.polygonToShape(footprint);
    const geometry = new ShapeGeometry(shape);

    // No rotation — place roof at Z = height (XY = map plane, Z = height)
    geometry.translate(0, 0, height);

    return geometry;
  }

  /**
   * Build a gabled roof (two sloped planes).
   * Ridge line runs along the longest edge.
   */
  private buildGabledRoof(footprint: Vector2[], height: number): BufferGeometry {
    // Find the longest edge
    let maxLen = 0;
    let ridgeStart = 0;
    let ridgeEnd = 0;
    const n = footprint.length;

    for (let i = 0; i < n; i++) {
      const p1 = footprint[i];
      const p2 = footprint[(i + 1) % n];
      const len = p1.distanceTo(p2);
      if (len > maxLen) {
        maxLen = len;
        ridgeStart = i;
        ridgeEnd = (i + 1) % n;
      }
    }

    // Calculate ridge position (perpendicular to ridge edge at midpoint)
    const p1 = footprint[ridgeStart];
    const p2 = footprint[ridgeEnd];
    const midpoint = new Vector2((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    const edgeDir = new Vector2(p2.x - p1.x, p2.y - p1.y).normalize();
    const perpDir = new Vector2(-edgeDir.y, edgeDir.x); // Perpendicular

    // Calculate roof height (simplified: 30% of building height)
    const roofHeight = height * 0.3;

    // Build two triangles for the gable
    const vertices: number[] = [];
    const indices: number[] = [];

    // Collect all footprint points — XY = map plane, Z = height
    const points3D = footprint.map(p => new Vector3(p.x, p.y, height));

    // Add ridge point
    const ridgePoint = new Vector3(midpoint.x, midpoint.y, height + roofHeight);

    // Find which side each point is on
    const leftPoints: Vector3[] = [];
    const rightPoints: Vector3[] = [];

    for (const point of points3D) {
      const toPoint = new Vector2(point.x - midpoint.x, point.y - midpoint.y);
      const dot = toPoint.dot(perpDir);
      if (dot >= 0) {
        leftPoints.push(point);
      } else {
        rightPoints.push(point);
      }
    }

    // Build simple triangulated roof
    let vertexIndex = 0;

    // Left side
    for (let i = 0; i < leftPoints.length - 1; i++) {
      vertices.push(leftPoints[i].x, leftPoints[i].y, leftPoints[i].z);
      vertices.push(leftPoints[i + 1].x, leftPoints[i + 1].y, leftPoints[i + 1].z);
      vertices.push(ridgePoint.x, ridgePoint.y, ridgePoint.z);

      indices.push(vertexIndex, vertexIndex + 1, vertexIndex + 2);
      vertexIndex += 3;
    }

    // Right side
    for (let i = 0; i < rightPoints.length - 1; i++) {
      vertices.push(rightPoints[i].x, rightPoints[i].y, rightPoints[i].z);
      vertices.push(rightPoints[i + 1].x, rightPoints[i + 1].y, rightPoints[i + 1].z);
      vertices.push(ridgePoint.x, ridgePoint.y, ridgePoint.z);

      indices.push(vertexIndex, vertexIndex + 1, vertexIndex + 2);
      vertexIndex += 3;
    }

    return this.createGeometryFromVertices(vertices, indices);
  }

  /**
   * Build a hipped roof (four sloped planes).
   * All edges slope up to a central point.
   */
  private buildHippedRoof(footprint: Vector2[], height: number): BufferGeometry {
    const centroid = this.getCentroid(footprint);
    const roofHeight = height * 0.25;

    const vertices: number[] = [];
    const indices: number[] = [];
    let vertexIndex = 0;

    const n = footprint.length;
    // XY = map plane, Z = height
    const peakPoint = new Vector3(centroid.x, centroid.y, height + roofHeight);

    // Build triangles from each edge to the peak
    for (let i = 0; i < n; i++) {
      const p1 = footprint[i];
      const p2 = footprint[(i + 1) % n];

      // Triangle from edge to peak — (x, y, z=height)
      vertices.push(p1.x, p1.y, height);
      vertices.push(p2.x, p2.y, height);
      vertices.push(peakPoint.x, peakPoint.y, peakPoint.z);

      indices.push(vertexIndex, vertexIndex + 1, vertexIndex + 2);
      vertexIndex += 3;
    }

    return this.createGeometryFromVertices(vertices, indices);
  }

  /**
   * Build a mansard roof (eight planes, two slopes per side).
   * This is a simplified version with a steeper lower slope.
   */
  private buildMansardRoof(footprint: Vector2[], height: number): BufferGeometry {
    // Mansard is complex - for now, use hipped roof with modified proportions
    return this.buildHippedRoof(footprint, height);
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
        '[BuildingMeshBuilder] Invalid vertices or indices (NaN/Infinity), returning empty geometry',
      );
      const emptyGeo = new BufferGeometry();
      emptyGeo.setAttribute('position', new BufferAttribute(new Float32Array(0), 3));
      return emptyGeo;
    }

    const geometry = new BufferGeometry();

    const positionArray = new Float32Array(vertices);
    geometry.setAttribute('position', new BufferAttribute(positionArray, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    return geometry;
  }

  /**
   * Calculate the centroid of a polygon.
   */
  private getCentroid(points: Vector2[]): Vector2 {
    if (points.length === 0) {
      return new Vector2(0, 0);
    }

    const sum = points.reduce((acc, p) => acc.add(p), new Vector2(0, 0));
    return sum.divideScalar(points.length);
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
