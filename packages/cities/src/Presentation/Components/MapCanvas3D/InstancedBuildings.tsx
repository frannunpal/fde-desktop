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

import { type FC, useMemo, useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import {
  InstancedMesh,
  BoxGeometry,
  Matrix4,
  MeshStandardMaterial,
  Vector3,
  Vector2,
  Quaternion,
} from 'three';
import type { Building } from '../../../Domain/Entities';
import { DEFAULT_MATERIAL_PROPS, DEFAULT_Z_LEVELS } from '../../../Shared/Constants';

// ============================================================================
// Types
// ============================================================================

export interface InstancedBuildingsProps {
  buildings: Building[];
  colorHex: string;
  centerOffset: Vector3;
  /** Z offset for the building base (default: DEFAULT_Z_LEVELS.buildingsOffset) */
  zOffset?: number;
  /** PBR roughness (default: DEFAULT_MATERIAL_PROPS.buildingRoughness) */
  roughness?: number;
  /** PBR metalness (default: DEFAULT_MATERIAL_PROPS.buildingMetalness) */
  metalness?: number;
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
  zOffset = DEFAULT_Z_LEVELS.buildingsOffset,
  roughness = DEFAULT_MATERIAL_PROPS.buildingRoughness,
  metalness = DEFAULT_MATERIAL_PROPS.buildingMetalness,
  onInstanceClick,
  onInstanceHover,
}) => {
  const { scene, gl, camera, raycaster } = useThree();

  // Ref to the imperatively-created mesh so raycasting effects can access it
  const meshRef = useRef<InstancedMesh | null>(null);
  // Ref to material for imperative roughness/metalness updates (avoids mesh rebuild)
  const materialRef = useRef<MeshStandardMaterial | null>(null);
  // Track last hovered id to avoid firing on every frame
  const currentHoverIdRef = useRef<string | null>(null);
  // Pointer position in NDC [-1,1] updated on pointermove
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  // Frame counter for throttling hover raycasts
  const frameCountRef = useRef(0);

  const validBuildings = useMemo(() => buildings.filter(isValidBuilding), [buildings]);

  const buildingIdLookup = useMemo(() => validBuildings.map(b => b.id), [validBuildings]);

  useEffect(() => {
    if (validBuildings.length === 0) return;

    // Build mesh
    const geometry = new BoxGeometry(1, 1, 1);
    const material = new MeshStandardMaterial({ color: colorHex, roughness, metalness });
    materialRef.current = material;
    const mesh = new InstancedMesh(geometry, material, validBuildings.length);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const quaternion = new Quaternion();

    for (let i = 0; i < validBuildings.length; i++) {
      const b = validBuildings[i];
      const obb = calculateOrientedBounds(b.footprint);
      const height = Math.max(b.height, 0.1);

      position.set(obb.centerX, obb.centerY, zOffset + height / 2);
      scale.set(obb.width, obb.depth, height);
      // Set rotation from footprint orientation (rotate around Z axis)
      quaternion.setFromAxisAngle(new Vector3(0, 0, 1), obb.angle);

      if (
        !isFinite(position.x) ||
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
    meshRef.current = mesh;

    return () => {
      meshRef.current = null;
      materialRef.current = null;
      scene.remove(mesh);
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose());
      } else {
        mesh.material.dispose();
      }
    };
  }, [
    scene,
    validBuildings,
    colorHex,
    centerOffset,
    zOffset,
    buildingIdLookup,
    onInstanceClick,
    onInstanceHover,
  ]);

  // Imperative material update — no mesh rebuild on Theatre scrub
  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.roughness = roughness;
    materialRef.current.metalness = metalness;
    materialRef.current.needsUpdate = true;
  }, [roughness, metalness]);

  // Track pointer position in NDC for raycasting
  useEffect(() => {
    const canvas = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      };
    };
    canvas.addEventListener('pointermove', onMove);
    return () => canvas.removeEventListener('pointermove', onMove);
  }, [gl.domElement]);

  // Click raycasting
  useEffect(() => {
    if (!onInstanceClick) return;
    const canvas = gl.domElement;
    const onClick = () => {
      if (!meshRef.current) return;
      raycaster.setFromCamera(new Vector2(pointerRef.current.x, pointerRef.current.y), camera);
      const hits = raycaster.intersectObject(meshRef.current);
      if (hits.length > 0 && hits[0].instanceId != null) {
        const id = buildingIdLookup[hits[0].instanceId];
        if (id) onInstanceClick(id);
      }
    };
    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [gl.domElement, camera, raycaster, onInstanceClick, buildingIdLookup]);

  // Hover raycasting — throttled to every 3 frames (~20 checks/s at 60fps)
  useFrame(() => {
    frameCountRef.current++;
    if (frameCountRef.current % 3 !== 0) return;
    if (!meshRef.current || !onInstanceHover) return;

    raycaster.setFromCamera(new Vector2(pointerRef.current.x, pointerRef.current.y), camera);
    const hits = raycaster.intersectObject(meshRef.current);

    if (hits.length > 0 && hits[0].instanceId != null) {
      const id = buildingIdLookup[hits[0].instanceId] ?? null;
      if (id !== currentHoverIdRef.current) {
        currentHoverIdRef.current = id;
        onInstanceHover(id);
      }
    } else if (currentHoverIdRef.current !== null) {
      currentHoverIdRef.current = null;
      onInstanceHover(null);
    }
  });

  // No JSX output — mesh lives imperatively in the scene
  return null;
};
