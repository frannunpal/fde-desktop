/**
 * MapCanvas3D - 3D visualization component using React Three Fiber
 *
 * Renders buildings as 3D meshes using BuildingMeshBuilder.
 * Uses OrbitControls for camera navigation.
 * Geometries are memoized to avoid rebuilding on every render.
 *
 * @see ACTION_PLAN.md - 9I
 */

import { type FC, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Color } from 'three';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { BuildingMeshBuilder } from '../../../infrastructure/adapters/BuildingMeshBuilder';
import { COLOUR_SCHEMES } from '../../../domain/entities';
import type { Building } from '../../../domain/entities';

// Singleton mesh builder (stable across renders)
const meshBuilder = new BuildingMeshBuilder();

// Constants for camera
const CAMERA_INITIAL_POSITION: [number, number, number] = [0, 300, 300];
const CAMERA_FOV = 45;
const GROUND_SIZE = 1000;
const MIN_ZOOM_DISTANCE = 50;
const MAX_ZOOM_DISTANCE = 1000;

// ============================================================================
// Building Geometry Component
// ============================================================================

interface BuildingMeshProps {
  building: Building;
  color: Color;
  onClick?: (buildingId: string) => void;
}

/**
 * Single building mesh - geometry is built once per building.
 */
const BuildingMesh: FC<BuildingMeshProps> = ({ building, color, onClick }) => {
  const geometry = useMemo(() => {
    try {
      return meshBuilder.build(building.footprint, building.height, building.roofType);
    } catch (e) {
      console.warn(`[Cities] Invalid geometry for building ${building.id}:`, e);
      return null;
    }
  }, [building.id, building.footprint, building.height, building.roofType]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      onClick={e => {
        e.stopPropagation();
        onClick?.(building.id);
      }}
    >
      <meshLambertMaterial color={color} />
    </mesh>
  );
};

// ============================================================================
// Props
// ============================================================================

export interface MapCanvas3DProps {
  /** Called when building is clicked */
  onBuildingClick?: (buildingId: string) => void;
}

// ============================================================================
// Component
// ============================================================================

/**
 * 3D canvas component for rendering city with Three.js.
 */
export const MapCanvas3D: FC<MapCanvas3DProps> = ({ onBuildingClick }) => {
  const buildings = useCitiesStore(s => s.buildings);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);

  // Get color scheme
  const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];

  // Memoize colors to avoid creating new Color objects on every render
  const buildingColor = useMemo(() => {
    return new Color(scheme.buildingColour ?? '#cccccc');
  }, [scheme.buildingColour]);

  const groundColor = useMemo(() => {
    return new Color(scheme.minorRoadColour ?? '#333333');
  }, [scheme.minorRoadColour]);

  return (
    <Canvas
      camera={{ position: CAMERA_INITIAL_POSITION, fov: CAMERA_FOV }}
      style={{ width: '100%', height: '100%' }}
    >
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[100, 200, 100]} intensity={0.8} />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
        <meshLambertMaterial color={groundColor} />
      </mesh>

      {/* Buildings */}
      {buildings.map(building => (
        <BuildingMesh
          key={building.id}
          building={building}
          color={buildingColor}
          onClick={onBuildingClick}
        />
      ))}

      {/* Camera controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={MIN_ZOOM_DISTANCE}
        maxDistance={MAX_ZOOM_DISTANCE}
      />
    </Canvas>
  );
};
