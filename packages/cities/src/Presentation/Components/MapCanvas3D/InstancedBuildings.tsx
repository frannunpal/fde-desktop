/**
 * InstancedBuildings - Optimized building rendering using InstancedMesh
 *
 * Uses Three.js InstancedMesh to render all buildings in a single draw call.
 * Each building is represented as a scaled box based on its bounding box.
 *
 * Coordinate system: XY = map plane (same as canvas 2D), Z = height.
 * Matches the original MapGenerator model_generator.ts convention.
 *
 * GPU lifecycle: mesh is added/removed from the scene imperatively via
 * useThree().scene, bypassing React's render cycle entirely for GPU objects.
 * This avoids StrictMode double-mount GPU leaks and context loss.
 */

import { type FC, useMemo, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import {
  InstancedMesh,
  BoxGeometry,
  Matrix4,
  MeshStandardMaterial,
  Vector3,
  Quaternion,
} from 'three';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// Types
// ============================================================================

export interface InstancedBuildingsProps {
  buildings: Building[];
  colorHex: string;
  centerOffset: Vector3;
  onInstanceClick?: (buildingId: string) => void;
  onInstanceHover?: (buildingId: string | null) => void;
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Calculate the oriented bounding box for a footprint.
 * Uses the longest edge direction as the primary axis, then projects
 * all points onto that axis and its perpendicular to find the tight
 * bounding box dimensions (OBB - Oriented Bounding Box).
 *
 * This fixes the AABB issue where rotated buildings appeared as axis-aligned
 * boxes extending beyond their actual footprint.
 */
function calculateOrientedBounds(footprint: { x: number; y: number }[]): {
  angle: number;
  width: number;
  depth: number;
  centerX: number;
  centerY: number;
} {
  if (!footprint || footprint.length < 3) {
    return { angle: 0, width: 1, depth: 1, centerX: 0, centerY: 0 };
  }

  // Find longest edge in the footprint
  let maxLen = 0;
  let edgeStart = 0;
  const n = footprint.length;

  for (let i = 0; i < n; i++) {
    const p1 = footprint[i];
    const p2 = footprint[(i + 1) % n];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > maxLen) {
      maxLen = len;
      edgeStart = i;
    }
  }

  const p1 = footprint[edgeStart];
  const p2 = footprint[(edgeStart + 1) % n];

  // Edge direction unit vector
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 0.001) {
    return { angle: 0, width: 1, depth: 1, centerX: p1.x, centerY: p1.y };
  }

  // Unit vectors: along edge (u) and perpendicular (v)
  const ux = dx / len;
  const uy = dy / len;
  const vx = -uy;
  const vy = ux;

  // Project all points onto u and v axes to find bounds
  let minU = Infinity,
    maxU = -Infinity;
  let minV = Infinity,
    maxV = -Infinity;

  for (const p of footprint) {
    const u = (p.x - p1.x) * ux + (p.y - p1.y) * uy;
    const v = (p.x - p1.x) * vx + (p.y - p1.y) * vy;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }

  // Dimensions in rotated frame
  const width = maxU - minU;
  const depth = maxV - minV;

  // Center in original coordinate system
  const centerU = (minU + maxU) / 2;
  const centerV = (minV + maxV) / 2;
  const centerX = p1.x + centerU * ux + centerV * vx;
  const centerY = p1.y + centerU * uy + centerV * vy;

  // Rotation angle (from positive X axis)
  const angle = Math.atan2(uy, ux);

  return {
    angle,
    width: Math.max(width, 0.1),
    depth: Math.max(depth, 0.1),
    centerX,
    centerY,
  };
}

function isValidBuilding(building: Building): boolean {
  if (!building || !building.footprint) return false;
  if (building.footprint.length < 3) return false;
  if (!isFinite(building.height) || building.height <= 0) return false;
  return true;
}

// ============================================================================
// Component
// ============================================================================

export const InstancedBuildings: FC<InstancedBuildingsProps> = ({
  buildings,
  colorHex,
  centerOffset,
  onInstanceClick,
  onInstanceHover,
}) => {
  const { scene } = useThree();

  const validBuildings = useMemo(
    () => buildings.filter(isValidBuilding),
    [buildings],
  );

  const buildingIdLookup = useMemo(
    () => validBuildings.map(b => b.id),
    [validBuildings],
  );

  useEffect(() => {
    if (validBuildings.length === 0) return;

    // Build mesh
    const geometry = new BoxGeometry(1, 1, 1);
    const material = new MeshStandardMaterial({ color: colorHex, roughness: 0.7, metalness: 0.1 });
    const mesh = new InstancedMesh(geometry, material, validBuildings.length);
    mesh.frustumCulled = false;

    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const quaternion = new Quaternion();
    const Z_OFFSET = 0.015; // above terrain layers (main roads=0.012)

    for (let i = 0; i < validBuildings.length; i++) {
      const b = validBuildings[i];
      const obb = calculateOrientedBounds(b.footprint);
      const height = Math.max(b.height, 0.1);

      position.set(obb.centerX, obb.centerY, Z_OFFSET + height / 2);
      scale.set(obb.width, obb.depth, height);
      // Set rotation from footprint orientation (rotate around Z axis)
      quaternion.setFromAxisAngle(new Vector3(0, 0, 1), obb.angle);

      if (!isFinite(position.x) ||
          !isFinite(position.y) ||
          !isFinite(position.z) ||
          !isFinite(scale.x) ||
          !isFinite(scale.y) ||
          !isFinite(scale.z)
      ) {
        matrix.identity();
      } else {
        matrix.compose(position, quaternion, scale);
      }
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // Apply centerOffset so the mesh is positioned the same as the terrain group
    mesh.position.copy(centerOffset);

    scene.add(mesh);

    return () => {
      scene.remove(mesh);
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose());
      } else {
        mesh.material.dispose();
      }
    };
  }, [scene, validBuildings, colorHex, centerOffset, buildingIdLookup, onInstanceClick, onInstanceHover]);

  // No JSX output — mesh lives imperatively in the scene
  return null;
};
