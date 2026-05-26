/**
 * buildMergedBuildingGeometry — Merge all building geometries into a single
 * BufferGeometry with vertex attributes for color, buildingId, and height.
 *
 * Supports two modes:
 *   1. **Simple** (building.parts === undefined): one ExtrudeGeometry per
 *      building from the footprint polygon (original behaviour).
 *   2. **Detailed** (building.parts !== undefined): multiple geometries per
 *      building (main body + setbacks + roof details). The **main** body and
 *      **setback** parts use ExtrudeGeometry from the original footprint
 *      (preserving road-grid alignment); cylinders, domes, shafts, and
 *      parapets use primitive geometries.
 *
 * Replaces 2000+ individual draw calls with 1 merged geometry. Each building's
 * identity is preserved via vertex attributes so the raycaster can identify
 * which building was clicked/hovered.
 *
 * Coordinate convention:
 *   XY = footprint plane, Z = height (ExtrudeGeometry depth direction).
 *   The parent group's rotation.x = -PI/2 lays them flat on XZ ground.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Building } from '../../Domain/Entities/Building';
import { getBuildingColorByHeight } from './convertToThreeScene';
import type { DetailedBuildingPart } from '../../Domain/Geometry/BuildingGeometryGenerator';
import { Vector2 } from 'three';

// ── Result type ─────────────────────────────────────────────────────────────

export interface MergedBuildingResult {
  geometry: THREE.BufferGeometry;
  idMap: string[];
  buildingCount: number;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getBounds(polygon: Vector2[]): Bounds {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const v of polygon) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  return { minX, maxX, minY, maxY };
}

function getCentroid(polygon: Vector2[]): Vector2 {
  const sum = polygon.reduce((a, b) => a.clone().add(b), new Vector2(0, 0));
  return sum.divideScalar(polygon.length);
}

/** Scale a polygon around its centroid by `scale` factor. */
function scaleFootprint(polygon: Vector2[], centroid: Vector2, scale: number): Vector2[] {
  return polygon.map(v => {
    const dx = v.x - centroid.x;
    const dy = v.y - centroid.y;
    return new Vector2(centroid.x + dx * scale, centroid.y + dy * scale);
  });
}

/** Create an extruded BufferGeometry from a footprint polygon. */
function createExtrudeGeometry(
  polygon: Vector2[],
  depth: number,
  zOffset: number,
): THREE.BufferGeometry {
  // Guard: skip footprints with NaN / Infinity coordinates
  for (const v of polygon) {
    if (!isFinite(v.x) || !isFinite(v.y)) {
      return new THREE.BufferGeometry();
    }
  }

  const shape = new THREE.Shape();
  shape.moveTo(polygon[0].x, polygon[0].y);
  for (let j = 1; j < polygon.length; j++) {
    shape.lineTo(polygon[j].x, polygon[j].y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });

  // Translate so center is at zOffset (Z = building height direction)
  geo.translate(0, 0, zOffset - depth / 2);
  return geo;
}

// ── Part geometry factory ────────────────────────────────────────────────────

function createPartGeometry(
  part: DetailedBuildingPart,
  footprint: Vector2[],
): THREE.BufferGeometry | null {
  switch (part.type) {
    case 'main': {
      // Use ExtrudeGeometry from the actual footprint → preserves grid alignment
      return createExtrudeGeometry(footprint, part.height, part.heightOffset);
    }

    case 'setback': {
      // Scale the footprint to match the setback size, then extrude
      const bounds = getBounds(footprint);
      const baseWidth = bounds.maxX - bounds.minX;
      const baseDepth = bounds.maxY - bounds.minY;
      const scaleX = baseWidth > 0 ? part.width / baseWidth : 1;
      const scaleY = baseDepth > 0 ? part.depth / baseDepth : 1;
      const scale = Math.min(scaleX, scaleY);
      const centroid = getCentroid(footprint);
      const scaled = scaleFootprint(footprint, centroid, scale);
      return createExtrudeGeometry(scaled, part.height, part.heightOffset);
    }

    case 'cylinder': {
      const radius = Math.min(part.width, part.depth) / 2;
      const geo = new THREE.CylinderGeometry(radius, radius, part.height, 16);
      geo.rotateX(Math.PI / 2);
      geo.translate(part.cx, part.cy, part.heightOffset);
      return geo;
    }

    case 'dome': {
      const radius = Math.min(part.width, part.depth) / 2;
      const geo = new THREE.SphereGeometry(radius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      geo.rotateX(Math.PI / 2);
      geo.translate(part.cx, part.cy, part.heightOffset);
      return geo;
    }

    default:
      return null;
  }
}

// ── Main entry ──────────────────────────────────────────────────────────────

export function buildMergedBuildingGeometry(buildings: Building[]): MergedBuildingResult {
  if (!buildings || buildings.length === 0) {
    return { geometry: new THREE.BufferGeometry(), idMap: [], buildingCount: 0 };
  }

  const geometries: THREE.BufferGeometry[] = [];
  const idMap: string[] = [];

  for (let i = 0; i < buildings.length; i++) {
    const building = buildings[i];
    const { footprint, height, id } = building;

    // Skip degenerate footprints
    if (!footprint || footprint.length < 3) continue;

    // Skip footprints with NaN / Infinity coordinates
    let hasNaN = false;
    for (const v of footprint) {
      if (!isFinite(v.x) || !isFinite(v.y)) {
        hasNaN = true;
        break;
      }
    }
    if (hasNaN) continue;

    // ── Collect part geometries for this building ──────────────────────────
    const partGeos: THREE.BufferGeometry[] = [];

    if (building.parts && building.parts.length > 0) {
      // Detailed mode: pass the original footprint for main/setback parts
      for (const part of building.parts) {
        const geo = createPartGeometry(part, footprint);
        if (geo) partGeos.push(geo);
      }
    } else {
      // Legacy mode: single ExtrudeGeometry from footprint
      const geo = createExtrudeGeometry(footprint, Math.max(1, height), height / 2);
      if (geo.getAttribute('position')) {
        partGeos.push(geo);
      } else {
        geo.dispose();
      }
    }

    if (partGeos.length === 0) continue;

    // ── Apply vertex attributes to ALL part geometries of this building ────
    const colorStr = getBuildingColorByHeight(building);
    const color = new THREE.Color(colorStr);

    for (let gi = 0; gi < partGeos.length; gi++) {
      const geo = partGeos[gi];
      const positionAttr = geo.getAttribute('position');
      if (!positionAttr) {
        geo.dispose();
        continue;
      }
      const vertexCount = positionAttr.count;

      // Color attribute (same color for all parts of this building)
      const colors = new Float32Array(vertexCount * 3);
      for (let v = 0; v < vertexCount; v++) {
        colors[v * 3] = color.r;
        colors[v * 3 + 1] = color.g;
        colors[v * 3 + 2] = color.b;
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

      // buildingId (numeric index for shader uniform comparison)
      const ids = new Float32Array(vertexCount);
      ids.fill(i);
      geo.setAttribute('buildingId', new THREE.Float32BufferAttribute(ids, 1));

      // buildingHeight (for per-building scanner range)
      const heights = new Float32Array(vertexCount);
      heights.fill(height);
      geo.setAttribute('buildingHeight', new THREE.Float32BufferAttribute(heights, 1));

      // Normalize index: convert all geometries to non-indexed so
      // mergeGeometries doesn't fail on mixed indexed/non-indexed input.
      // ExtrudeGeometry creates indexed geometry; Box/Cylinder/Sphere are non-indexed.
      if (geo.index) {
        const nonIndexed = geo.toNonIndexed();
        geo.dispose();
        partGeos[gi] = nonIndexed;
      }
    }

    geometries.push(...partGeos);
    idMap.push(id);
  }

  // Edge case: all buildings were degenerate
  if (geometries.length === 0) {
    return { geometry: new THREE.BufferGeometry(), idMap: [], buildingCount: 0 };
  }

  // Merge all geometries into one
  const merged = mergeGeometries(geometries, false);

  // Cleanup individual geometries
  for (const geo of geometries) {
    geo.dispose();
  }

  return {
    geometry: merged,
    idMap,
    buildingCount: geometries.length,
  };
}
