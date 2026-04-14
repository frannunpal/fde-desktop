/**
 * MapCanvas3D - 3D visualization component using React Three Fiber
 *
 * - Buildings centered at origin via bounding box offset
 * - HUD overlay with GizmoHelper and camera-mode selector
 * - Three camera control modes: Orbit, Map (pan-only), Fly
 */

import { type FC, useMemo, useState, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  MapControls,
  FlyControls,
  GizmoHelper,
  GizmoViewport,
} from '@react-three/drei';
import { Color, Vector3 } from 'three';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { BuildingMeshBuilder } from '../../../Infrastructure/Adapters/BuildingMeshBuilder';
import { MapMeshBuilder } from '../../../Infrastructure/Adapters/MapMeshBuilder';
import { COLOUR_SCHEMES } from '../../../Domain/Entities';
import type { Building, ColourScheme } from '../../../Domain/Entities';
import type { GeneratedMapData } from '../../../Application/Ports/IMapGenerator';

// Singleton mesh builder (stable across renders)
const meshBuilder = new BuildingMeshBuilder();
const terrainBuilder = new MapMeshBuilder();

// ============================================================================
// Types
// ============================================================================

type CameraMode = 'orbit' | 'map' | 'fly';

function defaultCameraPosition(groundSize: number): [number, number, number] {
  return [0, groundSize * 0.5, groundSize * 0.7];
}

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
  isSelected: boolean;
  isHovered: boolean;
  onClick?: (buildingId: string) => void;
  onHover?: (buildingId: string | null) => void;
}

const BuildingMesh: FC<BuildingMeshProps> = ({
  building,
  color,
  isSelected,
  isHovered,
  onClick,
  onHover,
}) => {
  const geometry = useMemo(() => {
    try {
      return meshBuilder.build(building.footprint, building.height, building.roofType);
    } catch (e) {
      console.warn(`[Cities] Invalid geometry for building ${building.id}:`, e);
      return null;
    }
  }, [building.id, building.footprint, building.height, building.roofType]);

  // Compute highlight color based on selection/hover state
  const highlightColor = useMemo(() => {
    if (isSelected) {
      // Saturate by 1.4x for selection
      const hsl = { h: 0, s: 0, l: 0 };
      color.getHSL(hsl);
      return new Color().setHSL(hsl.h, Math.min(hsl.s * 1.4, 1), hsl.l);
    }
    if (isHovered) {
      // Saturate by 1.15x for hover
      const hsl = { h: 0, s: 0, l: 0 };
      color.getHSL(hsl);
      return new Color().setHSL(hsl.h, Math.min(hsl.s * 1.15, 1), hsl.l);
    }
    return color;
  }, [color, isSelected, isHovered]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      onClick={e => {
        e.stopPropagation();
        onClick?.(building.id);
      }}
      onPointerOver={e => {
        e.stopPropagation();
        onHover?.(building.id);
      }}
      onPointerOut={() => {
        onHover?.(null);
      }}
    >
      <meshLambertMaterial color={highlightColor} />
    </mesh>
  );
};

// ============================================================================
// Terrain Meshes Component
// ============================================================================

interface TerrainMeshesProps {
  mapData: GeneratedMapData | null;
  scheme: ColourScheme;
}

const TerrainMeshes: FC<TerrainMeshesProps> = ({ mapData, scheme }) => {
  const meshes = useMemo(() => {
    if (!mapData) return null;

    return {
      sea: mapData.seaPolygon.length >= 3 ? terrainBuilder.buildSeaMesh(mapData.seaPolygon) : null,
      river:
        mapData.riverPolygon.length >= 3
          ? terrainBuilder.buildRiverMesh(mapData.riverPolygon)
          : null,
      parks: terrainBuilder.buildParksMeshes(mapData.parks),
      roads: {
        main: terrainBuilder.buildRoadMesh(mapData.roads.main, 8, 0.01),
        major: terrainBuilder.buildRoadMesh(mapData.roads.major, 5, 0.01),
        minor: terrainBuilder.buildRoadMesh(mapData.roads.minor, 2, 0.01),
      },
    };
  }, [mapData]);

  if (!meshes) return null;

  const seaColor = new Color(scheme.seaColour);
  const grassColor = new Color(scheme.grassColour ?? scheme.bgColour);
  const mainRoadColor = new Color(scheme.mainRoadColour ?? '#555555');
  const majorRoadColor = new Color(scheme.majorRoadColour ?? '#777777');
  const minorRoadColor = new Color(scheme.minorRoadColour ?? '#999999');

  return (
    <>
      {/* Sea - lowest layer */}
      {meshes.sea && (
        <mesh geometry={meshes.sea}>
          <meshLambertMaterial color={seaColor} />
        </mesh>
      )}

      {/* Parks */}
      {meshes.parks.map((geom, i) => (
        <mesh key={`park-${i}`} geometry={geom}>
          <meshLambertMaterial color={grassColor} />
        </mesh>
      ))}

      {/* River - above sea */}
      {meshes.river && (
        <mesh geometry={meshes.river}>
          <meshLambertMaterial color="#1a5276" />
        </mesh>
      )}

      {/* Roads - highest terrain layer */}
      {meshes.roads.main && (
        <mesh geometry={meshes.roads.main}>
          <meshLambertMaterial color={mainRoadColor} />
        </mesh>
      )}
      {meshes.roads.major && (
        <mesh geometry={meshes.roads.major}>
          <meshLambertMaterial color={majorRoadColor} />
        </mesh>
      )}
      {meshes.roads.minor && (
        <mesh geometry={meshes.roads.minor}>
          <meshLambertMaterial color={minorRoadColor} />
        </mesh>
      )}
    </>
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
        <MapControls enablePan={true} enableZoom={true} enableRotate={false} target={target} />
      );
    case 'fly':
      return <FlyControls movementSpeed={50} rollSpeed={0.3} dragToLook={true} />;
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
// HUD (rendered OUTSIDE Canvas to prevent camera movement issues)
// ============================================================================

interface HudProps {
  mode: CameraMode;
  onModeChange: (mode: CameraMode) => void;
  onResetCamera: () => void;
}

const HUD_BTN_STYLE: React.CSSProperties = {
  background: 'rgba(0,0,0,0.55)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: 4,
  fontSize: 11,
  fontFamily: 'monospace',
  padding: '3px 6px',
  cursor: 'pointer',
  outline: 'none',
};

const HUD_BADGE_STYLE: React.CSSProperties = {
  ...HUD_BTN_STYLE,
  border: 'none',
  padding: '3px 8px',
  letterSpacing: 1,
  userSelect: 'none',
  cursor: 'default',
};

const Hud: FC<HudProps> = ({ mode, onModeChange, onResetCamera }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 10,
        left: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'auto',
        zIndex: 10,
      }}
    >
      {/* Mode badge */}
      <span style={HUD_BADGE_STYLE}>{CAMERA_MODE_LABELS[mode].toUpperCase()}</span>

      {/* Mode selector */}
      <select
        value={mode}
        onChange={e => onModeChange(e.target.value as CameraMode)}
        style={HUD_BTN_STYLE}
      >
        {(Object.keys(CAMERA_MODE_LABELS) as CameraMode[]).map(m => (
          <option key={m} value={m} style={{ background: '#222', color: '#fff' }}>
            {CAMERA_MODE_LABELS[m]}
          </option>
        ))}
      </select>

      {/* Reset camera button */}
      <button onClick={onResetCamera} style={HUD_BTN_STYLE} title="Reset camera">
        ⌂
      </button>
    </div>
  );
};

// ============================================================================
// Scene content (needs useThree, must be inside Canvas)
// ============================================================================

interface SceneProps {
  buildings: Building[];
  mapData: GeneratedMapData | null;
  scheme: ColourScheme;
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
  cameraMode: CameraMode;
  sunAngle: number;
  sunElevation: number;
  onBuildingClick?: (buildingId: string) => void;
  onBuildingHover?: (buildingId: string | null) => void;
  resetCameraRef: React.MutableRefObject<(() => void) | null>;
}

const Scene: FC<SceneProps> = ({
  buildings,
  mapData,
  scheme,
  selectedBuildingId,
  hoveredBuildingId,
  cameraMode,
  sunAngle,
  sunElevation,
  onBuildingClick,
  onBuildingHover,
  resetCameraRef,
}) => {
  const { camera } = useThree();

  const buildingColor = useMemo(
    () => new Color(scheme.buildingColour ?? '#cccccc'),
    [scheme.buildingColour],
  );
  const groundColor = useMemo(() => new Color(scheme.bgColour ?? '#333333'), [scheme.bgColour]);

  // Compute sun light position from angle and elevation
  const sunPosition = useMemo(() => {
    const rad = (sunAngle * Math.PI) / 180;
    const elevRad = (sunElevation * Math.PI) / 180;
    const distance = 500;
    return new Vector3(
      Math.sin(rad) * Math.cos(elevRad) * distance,
      Math.sin(elevRad) * distance,
      Math.cos(rad) * Math.cos(elevRad) * distance,
    );
  }, [sunAngle, sunElevation]);

  // Compute bounding box center of all building footprints (world space)
  // Coordinate system: X/Y = map plane (Y increases downward), Z = height
  const { centerOffset, groundSize } = useMemo(() => {
    if (buildings.length === 0) {
      return { centerOffset: new Vector3(0, 0, 0), groundSize: 1000 };
    }

    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;

    for (const b of buildings) {
      for (const p of b.footprint) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const size = Math.max(maxX - minX, maxY - minY) * 1.5;

    const pos = defaultCameraPosition(size);
    camera.up.set(0, -1, 0);
    camera.position.set(...pos);
    camera.lookAt(0, 0, 0);

    return {
      centerOffset: new Vector3(-cx, -cy, 0),
      groundSize: Math.max(size, 500),
    };
  }, [buildings.length > 0 ? buildings[0].id : null]);

  const cameraTarget = useMemo(() => new Vector3(0, 0, 0), []);

  // Register reset callback so HUD (outside Canvas) can trigger it
  resetCameraRef.current = () => {
    const pos = defaultCameraPosition(groundSize);
    camera.up.set(0, -1, 0);
    camera.position.set(...pos);
    camera.lookAt(0, 0, 0);
  };

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[sunPosition.x, sunPosition.y, sunPosition.z]}
        intensity={0.8}
        castShadow
      />

      {/* Ground plane — XY plane, Z=0 (no rotation needed, XY = map plane) */}
      <mesh position={[0, 0, -0.005]} receiveShadow>
        <planeGeometry args={[groundSize, groundSize]} />
        <meshLambertMaterial color={groundColor} />
      </mesh>

      {/* scale={[-1,1,1]}: corrects X-axis mirror introduced by camera.up=[0,-1,0]
          so that 3D east/west matches 2D east/west */}
      <group scale={[-1, 1, 1]}>
        {/* Terrain (sea, river, parks, roads) — offset group to center at origin */}
        <group position={centerOffset}>
          <TerrainMeshes mapData={mapData} scheme={scheme} />
        </group>

        {/* Buildings — offset group to center at origin */}
        <group position={centerOffset}>
          {buildings.map(building => (
            <BuildingMesh
              key={building.id}
              building={building}
              color={buildingColor}
              isSelected={building.id === selectedBuildingId}
              isHovered={building.id === hoveredBuildingId}
              onClick={onBuildingClick}
              onHover={onBuildingHover}
            />
          ))}
        </group>
      </group>

      {/* Camera controls */}
      <CameraControls mode={cameraMode} target={cameraTarget} />

      {/* Gizmo helper (bottom-right corner) */}
      <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
        <GizmoViewport axisColors={['#ff4060', '#40ff80', '#4080ff']} labelColor="white" />
      </GizmoHelper>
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
  const mapData = useCitiesStore(s => s.mapData);
  const selectedBuildingId = useCitiesStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const hoverBuilding = useCitiesStore(s => s.hoverBuilding);
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const resetCameraRef = useRef<(() => void) | null>(null);

  const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* HUD overlay - OUTSIDE Canvas to prevent camera movement issues */}
      <Hud
        mode={cameraMode}
        onModeChange={setCameraMode}
        onResetCamera={() => resetCameraRef.current?.()}
      />

      <Canvas
        camera={{ position: [0, 400, 600], fov: 45, up: [0, -1, 0] }}
        style={{ width: '100%', height: '100%' }}
        shadows
      >
        <Scene
          buildings={buildings}
          mapData={mapData}
          scheme={scheme}
          selectedBuildingId={selectedBuildingId}
          hoveredBuildingId={hoveredBuildingId}
          cameraMode={cameraMode}
          sunAngle={sunAngle}
          sunElevation={sunElevation}
          onBuildingClick={onBuildingClick}
          onBuildingHover={hoverBuilding}
          resetCameraRef={resetCameraRef}
        />
      </Canvas>
    </div>
  );
};
