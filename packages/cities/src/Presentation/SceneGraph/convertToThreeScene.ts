/**
 * convertToThreeScene — Converts MapGenerator data into a THREE.Group
 *
 * Takes Building[] and GeneratedMapData from the generation pipeline
 * and produces a THREE.Group ready for rendering or GLTF export.
 *
 * Coordinate convention:
 *   MapGenerator uses Vector2 {x, y} where x=right, y=up (2D plane).
 *   Three.js is Y-up: we build geometry on XY plane then rotate the
 *   entire group -PI/2 on X to lay it flat on the XZ ground plane.
 *   After rotation: Vector2.x → three.js X, Vector2.y → three.js -Z.
 */
import * as THREE from 'three';
import { Vector2 } from 'three';
import type { Building } from '../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';

// ── Materials ────────────────────────────────────────────────────────────────

const DEFAULT_BUILDING_COLOR = 0x888899;
const DEFAULT_ROAD_COLOR = 0xaaaaaa;
const DEFAULT_PARK_COLOR = 0x50a050;
const DEFAULT_RIVER_COLOR = 0x1e78c8;
const DEFAULT_SEA_COLOR = 0x1a6ea0;
const DEFAULT_COAST_COLOR = 0xc4a882;

export interface ConvertOptions {
  buildingColor?: string;
  roadColor?: string;
  parkColor?: string;
  riverColor?: string;
  seaColor?: string;
  coastColor?: string;
  /** Function to derive a per-building color from its properties */
  getBuildingColor?: (building: Building, index: number) => string;
}

/**
 * Convert a single building to a THREE.Mesh with ExtrudeGeometry
 */
function buildingToMesh(building: Building, options: ConvertOptions): THREE.Mesh | null {
  const { footprint, height } = building;
  if (!footprint || footprint.length < 3) return null;

  // Build shape from footprint (on XY plane, like MapGenerator does)
  const shape = new THREE.Shape();
  shape.moveTo(footprint[0].x, footprint[0].y);
  for (let i = 1; i < footprint.length; i++) {
    shape.lineTo(footprint[i].x, footprint[i].y);
  }
  shape.closePath();

  const depth = Math.max(1, height);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });

  const color = options.getBuildingColor
    ? options.getBuildingColor(building, 0)
    : options.buildingColor ?? DEFAULT_BUILDING_COLOR;

  const mat = new THREE.MeshStandardMaterial({
    color: typeof color === 'string' ? color : color,
    roughness: 0.6,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.buildingId = building.id;
  mesh.userData.buildingHeight = height;

  return mesh;
}

/**
 * Convert road data to THREE.LineSegments
 */
function roadsToLines(roads: Vector2[][], color: string | number): THREE.LineSegments | null {
  const points: THREE.Vector3[] = [];
  for (const road of roads) {
    if (road.length < 2) continue;
    for (const pt of road) {
      points.push(new THREE.Vector3(pt.x, pt.y, 0));
    }
  }
  if (points.length < 2) return null;

  const geo = new THREE.BufferGeometry().setFromPoints(points);
  // Build indices for line segments (each pair is a segment)
  const indices: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    indices.push(i, i + 1);
  }
  geo.setIndex(indices);

  const mat = new THREE.LineBasicMaterial({
    color: typeof color === 'string' ? color : color,
  });
  return new THREE.LineSegments(geo, mat);
}

/**
 * Convert a polygon (Vector2[]) to a flat shape mesh
 */
function polygonToShapeMesh(
  polygon: Vector2[],
  color: string | number,
  opacity: number = 1,
): THREE.Mesh | null {
  if (polygon.length < 3) return null;

  const shape = new THREE.Shape();
  shape.moveTo(polygon[0].x, polygon[0].y);
  for (let i = 1; i < polygon.length; i++) {
    shape.lineTo(polygon[i].x, polygon[i].y);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  const mat = new THREE.MeshStandardMaterial({
    color: typeof color === 'string' ? color : color,
    transparent: opacity < 1,
    opacity,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Convert multiple polygons to meshes
 */
function polygonsToShapeMeshes(
  polygons: Vector2[][],
  color: string | number,
  opacity: number = 1,
): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  for (const poly of polygons) {
    const m = polygonToShapeMesh(poly, color, opacity);
    if (m) meshes.push(m);
  }
  return meshes;
}

// ============================================================================
// Main export
// ============================================================================

/**
 * Convert MapGenerator generation result to a THREE.Group
 *
 * The group contains all city geometry on the XY plane.
 * Apply rotation.x = -PI/2 to lay flat on the XZ ground plane.
 */
export function convertToThreeScene(
  buildings: Building[],
  mapData: GeneratedMapData,
  options: ConvertOptions = {},
): { group: THREE.Group; stats: CitySceneStats } {
  const group = new THREE.Group();
  let totalBuildings = 0;
  let totalRoads = 0;
  let totalParks = 0;

  // ── Buildings ────────────────────────────────────────────────────────────
  for (let i = 0; i < buildings.length; i++) {
    const mesh = buildingToMesh(buildings[i], options);
    if (mesh) {
      group.add(mesh);
      totalBuildings++;
    }
  }

  // ── Roads ────────────────────────────────────────────────────────────────
  const roadColor = options.roadColor ?? DEFAULT_ROAD_COLOR;

  const mainRoads = roadsToLines(mapData.roads.main, roadColor);
  if (mainRoads) { group.add(mainRoads); totalRoads += mapData.roads.main.length; }

  const majorRoads = roadsToLines(mapData.roads.major, roadColor);
  if (majorRoads) { group.add(majorRoads); totalRoads += mapData.roads.major.length; }

  const minorRoads = roadsToLines(mapData.roads.minor, roadColor);
  if (minorRoads) { group.add(minorRoads); totalRoads += mapData.roads.minor.length; }

  // Coastline roads
  const coastRoads = roadsToLines(mapData.coastlineRoads, roadColor);
  if (coastRoads) group.add(coastRoads);

  // ── Parks ────────────────────────────────────────────────────────────────
  const parkColor = options.parkColor ?? DEFAULT_PARK_COLOR;
  const parkMeshes = polygonsToShapeMeshes(mapData.parks, parkColor, 0.6);
  for (const m of parkMeshes) {
    group.add(m);
    totalParks++;
  }

  // ── River ────────────────────────────────────────────────────────────────
  if (mapData.riverPolygon.length >= 3) {
    const riverMesh = polygonToShapeMesh(mapData.riverPolygon, options.riverColor ?? DEFAULT_RIVER_COLOR, 0.7);
    if (riverMesh) group.add(riverMesh);
  }

  // ── Sea ──────────────────────────────────────────────────────────────────
  if (mapData.seaPolygon.length >= 3) {
    const seaMesh = polygonToShapeMesh(mapData.seaPolygon, options.seaColor ?? DEFAULT_SEA_COLOR, 0.7);
    if (seaMesh) group.add(seaMesh);
  }

  // ── Coastline ────────────────────────────────────────────────────────────
  if (mapData.coastline.length >= 3) {
    const coastMesh = polygonToShapeMesh(mapData.coastline, options.coastColor ?? DEFAULT_COAST_COLOR, 0.8);
    if (coastMesh) group.add(coastMesh);
  }

  // ── Secondary river ──────────────────────────────────────────────────────
  if (mapData.secondaryRiver.length >= 3) {
    const secRiverMesh = polygonToShapeMesh(
      mapData.secondaryRiver,
      options.riverColor ?? DEFAULT_RIVER_COLOR,
      0.5,
    );
    if (secRiverMesh) group.add(secRiverMesh);
  }

  // Rotate the entire group to lay flat on XZ plane
  // XY plane (ExtrudeGeometry default) → XZ plane (three.js ground)
  // After rotation: x→x, y→-z, z→y
  group.rotation.x = -Math.PI / 2;

  return {
    group,
    stats: {
      buildingCount: totalBuildings,
      roadCount: totalRoads,
      parkCount: totalParks,
    },
  };
}

export interface CitySceneStats {
  buildingCount: number;
  roadCount: number;
  parkCount: number;
}

/**
 * Generate a deterministic color for a building based on its height
 */
export function getBuildingColorByHeight(building: Building): string {
  const h = building.height;
  // Shorter buildings → lighter, taller → darker, with a slight hue shift
  const normalized = Math.min(1, h / 50);
  const r = Math.round(180 - normalized * 60);
  const g = Math.round(170 - normalized * 40);
  const b = Math.round(160 - normalized * 30);
  return `rgb(${r}, ${g}, ${b})`;
}
