/**
 * CityRoads - Road ribbons for 3D city visualization
 *
 * Renders roads as flat ribbons with different widths and colors
 * based on road type (main/major/minor).
 *
 * @see PLAN-3D-Refinado.md - FASE 5: Buildings & Roads
 */

import { useMemo } from 'react';
import * as THREE from 'three';
import { useRoadsWithMetadata } from '../../Hooks/useSceneData3D';
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator';
// Z_LEVELS available for future road elevation features
// import { DEFAULT_Z_LEVELS } from '../../../Shared/Constants/zLevels'

// ============================================================================
// Road Geometry Factory
// ============================================================================

/**
 * Create a ribbon geometry from a polyline
 *
 * @param points - Polyline points in canvas coordinates
 * @param width - Road width
 * @param canvasToWorld - Coordinate transformation function
 * @param zLevel - Base elevation
 */
function createRoadRibbon(
  points: THREE.Vector2[],
  width: number,
  canvasToWorld: (x: number, y: number, elevation?: number) => { x: number; y: number; z: number },
  zLevel: number,
): THREE.BufferGeometry | null {
  if (points.length < 2) return null;

  const vertices: number[] = [];
  const indices: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const halfWidth = width / 2;
  let vertexIndex = 0;

  // First point
  const firstWorld = canvasToWorld(points[0].x, points[0].y, zLevel);
  const nextWorld = canvasToWorld(points[1].x, points[1].y, zLevel);

  // Calculate perpendicular direction
  const dx = nextWorld.x - firstWorld.x;
  const dz = nextWorld.z - firstWorld.z;
  const len = Math.sqrt(dx * dx + dz * dz) || 1;
  const perpX = (-dz / len) * halfWidth;
  const perpZ = (dx / len) * halfWidth;

  // Left vertex
  vertices.push(firstWorld.x + perpX, zLevel, firstWorld.z + perpZ);
  normals.push(0, 1, 0);
  uvs.push(0, 0);

  // Right vertex
  vertices.push(firstWorld.x - perpX, zLevel, firstWorld.z - perpZ);
  normals.push(0, 1, 0);
  uvs.push(1, 0);

  vertexIndex += 2;

  // Middle points
  for (let i = 1; i < points.length - 1; i++) {
    const prevWorld = canvasToWorld(points[i - 1].x, points[i - 1].y, zLevel);
    const currWorld = canvasToWorld(points[i].x, points[i].y, zLevel);
    const nextWorld = canvasToWorld(points[i + 1].x, points[i + 1].y, zLevel);

    // Average direction
    const dx1 = currWorld.x - prevWorld.x;
    const dz1 = currWorld.z - prevWorld.z;
    const dx2 = nextWorld.x - currWorld.x;
    const dz2 = nextWorld.z - currWorld.z;
    const len1 = Math.sqrt(dx1 * dx1 + dz1 * dz1) || 1;
    const len2 = Math.sqrt(dx2 * dx2 + dz2 * dz2) || 1;

    // Normalize and average
    const nx1 = dx1 / len1,
      nz1 = dz1 / len1;
    const nx2 = dx2 / len2,
      nz2 = dz2 / len2;
    const avgNx = (nx1 + nx2) / 2;
    const avgNz = (nz1 + nz2) / 2;
    const avgLen = Math.sqrt(avgNx * avgNx + avgNz * avgNz) || 1;

    const perpX = (-avgNz / avgLen) * halfWidth;
    const perpZ = (avgNx / avgLen) * halfWidth;

    // Left vertex
    vertices.push(currWorld.x + perpX, zLevel, currWorld.z + perpZ);
    normals.push(0, 1, 0);
    uvs.push(0, i / points.length);

    // Right vertex
    vertices.push(currWorld.x - perpX, zLevel, currWorld.z - perpZ);
    normals.push(0, 1, 0);
    uvs.push(1, i / points.length);

    // Connect to previous
    const prevLeft = vertexIndex - 2;
    const prevRight = vertexIndex - 1;
    const currLeft = vertexIndex;
    const currRight = vertexIndex + 1;

    indices.push(prevLeft, currLeft, prevRight);
    indices.push(prevRight, currLeft, currRight);

    vertexIndex += 2;
  }

  // Last point
  const lastIdx = points.length - 1;
  const prevLastWorld = canvasToWorld(points[lastIdx - 1].x, points[lastIdx - 1].y, zLevel);
  const lastWorld = canvasToWorld(points[lastIdx].x, points[lastIdx].y, zLevel);

  const ddx = lastWorld.x - prevLastWorld.x;
  const ddz = lastWorld.z - prevLastWorld.z;
  const llen = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
  const pperpX = (-ddz / llen) * halfWidth;
  const pperpZ = (ddx / llen) * halfWidth;

  // Left vertex
  vertices.push(lastWorld.x + pperpX, zLevel, lastWorld.z + pperpZ);
  normals.push(0, 1, 0);
  uvs.push(0, 1);

  // Right vertex
  vertices.push(lastWorld.x - pperpX, zLevel, lastWorld.z - pperpZ);
  normals.push(0, 1, 0);
  uvs.push(1, 1);

  // Connect
  const pprevLeft = vertexIndex - 2;
  const pprevRight = vertexIndex - 1;
  const ccurrLeft = vertexIndex;
  const ccurrRight = vertexIndex + 1;

  indices.push(pprevLeft, ccurrLeft, pprevRight);
  indices.push(pprevRight, ccurrLeft, ccurrRight);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  return geometry;
}

// ============================================================================
// Road Materials
// ============================================================================

function createRoadMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.8,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

const MAIN_ROAD_COLOR = '#555555'; // Dark gray
const MAJOR_ROAD_COLOR = '#777777'; // Medium gray
const MINOR_ROAD_COLOR = '#999999'; // Light gray

// ============================================================================
// Component
// ============================================================================

/**
 * City roads rendered as flat ribbons
 */
export function CityRoads() {
  const roads = useRoadsWithMetadata();
  const { isInitialized, canvasToWorld } = useSceneCoordinator();

  // Create geometries for each road
  const roadGeometries = useMemo(() => {
    if (!isInitialized || !roads) return { main: [], major: [], minor: [] };

    const main: THREE.BufferGeometry[] = [];
    const major: THREE.BufferGeometry[] = [];
    const minor: THREE.BufferGeometry[] = [];

    for (const road of roads) {
      const geom = createRoadRibbon(road.polyline, road.width, canvasToWorld, road.zLevel);
      if (geom) {
        if (road.type === 'main') main.push(geom);
        else if (road.type === 'major') major.push(geom);
        else minor.push(geom);
      }
    }

    return { main, major, minor };
  }, [isInitialized, roads, canvasToWorld]);

  // Materials
  const mainMaterial = useMemo(() => createRoadMaterial(MAIN_ROAD_COLOR), []);
  const majorMaterial = useMemo(() => createRoadMaterial(MAJOR_ROAD_COLOR), []);
  const minorMaterial = useMemo(() => createRoadMaterial(MINOR_ROAD_COLOR), []);

  if (!isInitialized || !roads) return null;

  return (
    <group name="city-roads">
      {/* Main roads */}
      {roadGeometries.main.map((geometry, index) => (
        <mesh key={`main-${index}`} geometry={geometry} material={mainMaterial} />
      ))}

      {/* Major roads */}
      {roadGeometries.major.map((geometry, index) => (
        <mesh key={`major-${index}`} geometry={geometry} material={majorMaterial} />
      ))}

      {/* Minor roads */}
      {roadGeometries.minor.map((geometry, index) => (
        <mesh key={`minor-${index}`} geometry={geometry} material={minorMaterial} />
      ))}
    </group>
  );
}
