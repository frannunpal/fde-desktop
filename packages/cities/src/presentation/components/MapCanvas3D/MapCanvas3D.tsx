/**
 * MapCanvas3D - 3D visualization component using React Three Fiber
 *
 * - Buildings centered at origin via bounding box offset
 * - HUD overlay with GizmoHelper and camera-mode selector
 * - Three camera control modes: Orbit, Map (pan-only), Fly
 */

import { type FC, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, MapControls, FlyControls, GizmoHelper, GizmoViewport, Html } from '@react-three/drei';
import { Color, Vector3 } from 'three';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { BuildingMeshBuilder } from '../../../infrastructure/adapters/BuildingMeshBuilder';
import { COLOUR_SCHEMES } from '../../../domain/entities';
import type { Building } from '../../../domain/entities';

// Singleton mesh builder (stable across renders)
const meshBuilder = new BuildingMeshBuilder();

// ============================================================================
// Types
// ============================================================================

type CameraMode = 'orbit' | 'map' | 'fly';

const CAMERA_MODE_LABELS: Record<CameraMode, string> = {
  orbit: 'Orbit',
  map: 'Map',
  fly: 'Fly',
};

// ============================================================================
// Building Geometry Component
// ============================================================================

interface BuildingMeshProps {
  building: Building;
  color: Color;
  onClick?: (buildingId: string) => void;
}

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
// Camera Controls — swapped based on mode
// ============================================================================

interface CameraControlsProps {
  mode: CameraMode;
  target: Vector3;
}

const CameraControls: FC<CameraControlsProps> = ({ mode, target }) => {
  switch (mode) {
    case 'map':
      return (
        <MapControls
          enablePan={true}
          enableZoom={true}
          enableRotate={false}
          target={target}
        />
      );
    case 'fly':
      return (
        <FlyControls
          movementSpeed={50}
          rollSpeed={0.3}
          dragToLook={true}
        />
      );
    default:
      return (
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={20}
          maxDistance={2000}
          target={target}
        />
      );
  }
};

// ============================================================================
// HUD (rendered inside the Canvas via Html from drei)
// ============================================================================

interface HudProps {
  mode: CameraMode;
  onModeChange: (mode: CameraMode) => void;
}

const Hud: FC<HudProps> = ({ mode, onModeChange }) => {
  return (
    <Html
      // Anchor to top-left of canvas, no transform, always on top
      fullscreen
      style={{ pointerEvents: 'none' }}
    >
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        {/* Mode badge */}
        <span
          style={{
            background: 'rgba(0,0,0,0.55)',
            color: '#fff',
            fontSize: 11,
            fontFamily: 'monospace',
            padding: '3px 8px',
            borderRadius: 4,
            letterSpacing: 1,
            userSelect: 'none',
          }}
        >
          {CAMERA_MODE_LABELS[mode].toUpperCase()}
        </span>

        {/* Mode selector */}
        <select
          value={mode}
          onChange={e => onModeChange(e.target.value as CameraMode)}
          style={{
            background: 'rgba(0,0,0,0.55)',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: 4,
            fontSize: 11,
            fontFamily: 'monospace',
            padding: '3px 6px',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          {(Object.keys(CAMERA_MODE_LABELS) as CameraMode[]).map(m => (
            <option key={m} value={m} style={{ background: '#222', color: '#fff' }}>
              {CAMERA_MODE_LABELS[m]}
            </option>
          ))}
        </select>
      </div>
    </Html>
  );
};

// ============================================================================
// Scene content (needs useThree, must be inside Canvas)
// ============================================================================

interface SceneProps {
  buildings: Building[];
  buildingColor: Color;
  groundColor: Color;
  cameraMode: CameraMode;
  onCameraModeChange: (mode: CameraMode) => void;
  onBuildingClick?: (buildingId: string) => void;
}

const Scene: FC<SceneProps> = ({
  buildings,
  buildingColor,
  groundColor,
  cameraMode,
  onCameraModeChange,
  onBuildingClick,
}) => {
  const { camera } = useThree();

  // Compute bounding box center of all building footprints (world space)
  const { centerOffset, groundSize } = useMemo(() => {
    if (buildings.length === 0) {
      return { centerOffset: new Vector3(0, 0, 0), groundSize: 1000 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (const b of buildings) {
      for (const p of b.footprint) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minZ) minZ = p.y;
        if (p.y > maxZ) maxZ = p.y;
      }
    }

    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const size = Math.max(maxX - minX, maxZ - minZ) * 1.5;

    // Position camera above the center on first load
    camera.position.set(0, size * 0.6, size * 0.6);

    return {
      centerOffset: new Vector3(-cx, 0, -cz),
      groundSize: Math.max(size, 500),
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildings.length > 0 ? buildings[0].id : null]);

  const cameraTarget = useMemo(() => new Vector3(0, 0, 0), []);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[100, 200, 100]} intensity={0.8} />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[groundSize, groundSize]} />
        <meshLambertMaterial color={groundColor} />
      </mesh>

      {/* Buildings — offset group to center at origin */}
      <group position={centerOffset}>
        {buildings.map(building => (
          <BuildingMesh
            key={building.id}
            building={building}
            color={buildingColor}
            onClick={onBuildingClick}
          />
        ))}
      </group>

      {/* Camera controls */}
      <CameraControls mode={cameraMode} target={cameraTarget} />

      {/* Gizmo helper (bottom-right corner) */}
      <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
        <GizmoViewport
          axisColors={['#ff4060', '#40ff80', '#4080ff']}
          labelColor="white"
        />
      </GizmoHelper>

      {/* HUD overlay */}
      <Hud mode={cameraMode} onModeChange={onCameraModeChange} />
    </>
  );
};

// ============================================================================
// Props
// ============================================================================

export interface MapCanvas3DProps {
  onBuildingClick?: (buildingId: string) => void;
}

// ============================================================================
// Component
// ============================================================================

export const MapCanvas3D: FC<MapCanvas3DProps> = ({ onBuildingClick }) => {
  const buildings = useCitiesStore(s => s.buildings);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');

  const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];

  const buildingColor = useMemo(() => new Color(scheme.buildingColour ?? '#cccccc'), [scheme.buildingColour]);
  const groundColor = useMemo(() => new Color(scheme.bgColour ?? '#333333'), [scheme.bgColour]);

  return (
    <Canvas
      camera={{ position: [0, 400, 400], fov: 45 }}
      style={{ width: '100%', height: '100%' }}
    >
      <Scene
        buildings={buildings}
        buildingColor={buildingColor}
        groundColor={groundColor}
        cameraMode={cameraMode}
        onCameraModeChange={setCameraMode}
        onBuildingClick={onBuildingClick}
      />
    </Canvas>
  );
};
