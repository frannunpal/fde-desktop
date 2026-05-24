/**
 * buildMergedBuildingGeometry — Merge all building geometries into a single
 * BufferGeometry with vertex attributes for color, buildingId, and height.
 *
 * Replaces 2000+ individual ExtrudeGeometry meshes with one merged geometry,
 * reducing draw calls from N buildings to 1. Each building's identity is
 * preserved via vertex attributes so the raycaster can identify which
 * building was clicked/hovered, and the ShaderMaterial can apply per-building
 * selection dimming / highlight.
 *
 * Coordinate convention (same as convertToThreeScene):
 *   Buildings are created on the XY plane (ExtrudeGeometry default).
 *   The parent group's rotation.x = -PI/2 lays them flat on XZ ground.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Building } from '../../Domain/Entities/Building';
import { getBuildingColorByHeight } from './convertToThreeScene';

// ── Result type ─────────────────────────────────────────────────────────────

export interface MergedBuildingResult {
  /** The single merged BufferGeometry with position, normal, uv, color,
   *  buildingId (float), buildingHeight (float) vertex attributes. */
  geometry: THREE.BufferGeometry;
  /** Maps numeric index (stored in buildingId vertex attribute) back to
   *  the original string building ID for click/hover event handling. */
  idMap: string[];
  /** Number of buildings successfully merged (skipped degenerates). */
  buildingCount: number;
}

// ── Main entry ──────────────────────────────────────────────────────────────

/**
 * Merge all building geometries into a single BufferGeometry.
 *
 * For each building:
 *   1. Create THREE.Shape from footprint polygon
 *   2. ExtrudeGeometry(shape, {depth: height})
 *   3. Add vertex attributes:
 *      - `color` (vec3) — from getBuildingColorByHeight
 *      - `buildingId` (float) — numeric index 0..N-1
 *      - `buildingHeight` (float) — extrude depth
 *   4. mergeGeometries() combines all into one
 *
 * @returns Merged geometry + idMap for reverse-lookup in raycaster.
 */
export function buildMergedBuildingGeometry(
  buildings: Building[],
): MergedBuildingResult {
  if (!buildings || buildings.length === 0) {
    return { geometry: new THREE.BufferGeometry(), idMap: [], buildingCount: 0 };
  }

  const geometries: THREE.BufferGeometry[] = [];
  const idMap: string[] = [];

  for (let i = 0; i < buildings.length; i++) {
    const building = buildings[i];
    const { footprint, height, id } = building;

    // Skip degenerate footprints (same as convertToThreeScene.buildingToMesh)
    if (!footprint || footprint.length < 3) continue;

    // Build Shape from footprint polygon (CCW expected by ExtrudeGeometry)
    const shape = new THREE.Shape();
    shape.moveTo(footprint[0].x, footprint[0].y);
    for (let j = 1; j < footprint.length; j++) {
      shape.lineTo(footprint[j].x, footprint[j].y);
    }
    shape.closePath();

    // Extrude geometry (same params as buildingToMesh)
    const depth = Math.max(1, height);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
    });

    const positionAttr = geo.getAttribute('position');
    if (!positionAttr) {
      geo.dispose();
      continue;
    }
    const vertexCount = positionAttr.count;

    // ── Vertex color (from getBuildingColorByHeight) ────────────────────────
    const colorStr = getBuildingColorByHeight(building);
    const color = new THREE.Color(colorStr);
    const colors = new Float32Array(vertexCount * 3);
    for (let v = 0; v < vertexCount; v++) {
      colors[v * 3] = color.r;
      colors[v * 3 + 1] = color.g;
      colors[v * 3 + 2] = color.b;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    // ── buildingId (numeric index for shader uniform comparison) ────────────
    const ids = new Float32Array(vertexCount);
    ids.fill(i);
    geo.setAttribute('buildingId', new THREE.Float32BufferAttribute(ids, 1));

    // ── buildingHeight (for per-building scanner range) ─────────────────────
    const heights = new Float32Array(vertexCount);
    heights.fill(depth);
    geo.setAttribute('buildingHeight', new THREE.Float32BufferAttribute(heights, 1));

    geometries.push(geo);
    idMap.push(id);
  }

  // Edge case: all buildings were degenerate
  if (geometries.length === 0) {
    return { geometry: new THREE.BufferGeometry(), idMap: [], buildingCount: 0 };
  }

  // Merge all geometries into one
  // Each geometry already has position, normal, uv, color, buildingId, buildingHeight
  const merged = mergeGeometries(geometries, false);

  // Cleanup individual geometries (free GPU memory)
  for (const geo of geometries) {
    geo.dispose();
  }

  return {
    geometry: merged,
    idMap,
    buildingCount: geometries.length,
  };
}
