/**
 * MapCanvas3D - 3D visualization component using React Three Fiber
 *
 * Coordinate system: XY = map plane (X right, Y down — same as canvas 2D),
 * Z = height. This matches the original MapGenerator model_generator.ts
 * convention: shape.moveTo(p.x, p.y) + ExtrudeGeometry depth = height.
 *
 * Camera uses Three.js defaults (up=[0,1,0]). No camera.up hacks,
 * no scale={[-1,1,1]} mirror — those were the source of all previous bugs.
 *
 * Camera is positioned at [0, -size*0.7, size*0.6] looking at [0,0,0],
 * which places it "north" of the map (negative Y) elevated above it (+Z).
 * With up=[0,0,1] the Z axis reads as "up" in the viewport.
 */

import { type FC, useMemo, useState, useRef, useEffect, Suspense } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  MapControls,
  FlyControls,
  GizmoHelper,
  GizmoViewport,
  Environment,
  Preload,
  Sky,
} from '@react-three/drei';
import { Color, Vector3, FogExp2 } from 'three';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { MapMeshBuilder } from '../../../Infrastructure/Adapters/MapMeshBuilder';
import { COLOUR_SCHEMES } from '../../../Domain/Entities';
import type { Building, ColourScheme } from '../../../Domain/Entities';
import type { GeneratedMapData } from '../../../Application/Ports/IMapGenerator';
import { PerfOverlay } from './PerfOverlay';
import { InstancedBuildings } from './InstancedBuildings';
import { BuildingHighlights } from './BuildingHighlight';
import {
  TheatreEditorProvider,
  TheatreEditorSheetProvider,
  useTheatreValues,
} from './TheatreEditor';
import { SceneInspectorLayout } from './SceneInspectorLayout';
import { getDefaultValues } from './theatreSchema';
import { ENVIRONMENT_PRESETS } from '../../../Shared/Constants';
import type { ZLevels, RoadWidths, TerrainMaterialProps } from '../../../Shared/Types';

const terrainBuilder = new MapMeshBuilder();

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
// Terrain Meshes
// ============================================================================

interface TerrainMeshesProps {
  mapData: GeneratedMapData | null;
  scheme: ColourScheme;
  zLevels: ZLevels;
  roadWidths: RoadWidths;
  materialProps: TerrainMaterialProps;
}

const TerrainMeshes: FC<TerrainMeshesProps> = ({
  mapData,
  scheme,
  zLevels,
  roadWidths,
  materialProps,
}) => {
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
        main: terrainBuilder.buildRoadMesh(mapData.roads.main, roadWidths.main, zLevels.mainRoads),
        major: terrainBuilder.buildRoadMesh(
          mapData.roads.major,
          roadWidths.major,
          zLevels.majorRoads,
        ),
        minor: terrainBuilder.buildRoadMesh(
          mapData.roads.minor,
          roadWidths.minor,
          zLevels.minorRoads,
        ),
      },
    };
  }, [
    mapData,
    roadWidths.main,
    roadWidths.major,
    roadWidths.minor,
    zLevels.mainRoads,
    zLevels.majorRoads,
    zLevels.minorRoads,
  ]);

  if (!meshes) return null;

  const seaColor = new Color(scheme.seaColour);
  const grassColor = new Color(scheme.grassColour ?? scheme.bgColour);
  const mainRoadColor = new Color(scheme.mainRoadColour ?? '#555555');
  const majorRoadColor = new Color(scheme.majorRoadColour ?? '#777777');
  const minorRoadColor = new Color(scheme.minorRoadColour ?? '#999999');

  return (
    <>
      {meshes.sea && (
        <mesh geometry={meshes.sea}>
          <meshStandardMaterial
            color={seaColor}
            roughness={materialProps.seaRoughness}
            metalness={materialProps.seaMetalness}
          />
        </mesh>
      )}
      {meshes.parks.map((geom, i) => (
        <mesh key={`park-${i}`} geometry={geom}>
          <meshStandardMaterial
            color={grassColor}
            roughness={materialProps.parksRoughness}
            metalness={materialProps.parksMetalness}
          />
        </mesh>
      ))}
      {meshes.river && (
        <mesh geometry={meshes.river}>
          <meshStandardMaterial
            color="#1a5276"
            roughness={materialProps.riverRoughness}
            metalness={materialProps.riverMetalness}
          />
        </mesh>
      )}
      {meshes.roads.main && (
        <mesh geometry={meshes.roads.main}>
          <meshStandardMaterial
            color={mainRoadColor}
            roughness={materialProps.roadRoughness}
            metalness={materialProps.roadMetalness}
          />
        </mesh>
      )}
      {meshes.roads.major && (
        <mesh geometry={meshes.roads.major}>
          <meshStandardMaterial
            color={majorRoadColor}
            roughness={materialProps.roadRoughness}
            metalness={materialProps.roadMetalness}
          />
        </mesh>
      )}
      {meshes.roads.minor && (
        <mesh geometry={meshes.roads.minor}>
          <meshStandardMaterial
            color={minorRoadColor}
            roughness={materialProps.roadRoughness}
            metalness={materialProps.roadMetalness}
          />
        </mesh>
      )}
    </>
  );
};

// ============================================================================
// Camera Controls
// ============================================================================

interface CameraControlsProps {
  mode: CameraMode;
  target: Vector3;
  minDistance: number;
  maxDistance: number;
}

const CameraControls: FC<CameraControlsProps> = ({ mode, target, minDistance, maxDistance }) => {
  switch (mode) {
    case 'map':
      return <MapControls enablePan enableZoom enableRotate={false} target={target} />;
    case 'fly':
      return <FlyControls movementSpeed={50} rollSpeed={0.3} dragToLook />;
    default:
      return (
        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          minDistance={minDistance}
          maxDistance={maxDistance}
          target={target}
        />
      );
  }
};

// ============================================================================
// HUD (outside Canvas)
// ============================================================================

const HUD_BTN: React.CSSProperties = {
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

interface HudProps {
  mode: CameraMode;
  onModeChange: (mode: CameraMode) => void;
  onResetCamera: () => void;
}

const Hud: FC<HudProps> = ({ mode, onModeChange, onResetCamera }) => (
  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 8, zIndex: 10 }}>
    <span
      style={{
        ...HUD_BTN,
        border: 'none',
        padding: '3px 8px',
        letterSpacing: 1,
        cursor: 'default',
        userSelect: 'none',
      }}
    >
      {CAMERA_MODE_LABELS[mode].toUpperCase()}
    </span>
    <select value={mode} onChange={e => onModeChange(e.target.value as CameraMode)} style={HUD_BTN}>
      {(Object.keys(CAMERA_MODE_LABELS) as CameraMode[]).map(m => (
        <option key={m} value={m} style={{ background: '#222', color: '#fff' }}>
          {CAMERA_MODE_LABELS[m]}
        </option>
      ))}
    </select>
    <button onClick={onResetCamera} style={HUD_BTN} title="Reset camera">
      ⬆️
    </button>
  </div>
);

// ============================================================================
// Scene (inside Canvas)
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
  environmentPreset: string;
  showTheatreEditor: boolean;
  onBuildingClick?: (buildingId: string) => void;
  onBuildingHover?: (buildingId: string | null) => void;
  resetCameraRef: React.RefObject<(() => void) | null>;
  glRef?: React.RefObject<WebGLRenderer | null>;
  // New Theatre-controllable props from store
  zLevels: ZLevels;
  roadWidths: RoadWidths;
  materialProps: TerrainMaterialProps;
  buildingRoughness: number;
  buildingMetalness: number;
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;
  cameraFov: number;
  cameraNear: number;
  cameraFar: number;
  orbitMinDistance: number;
  orbitMaxDistance: number;
  fogDensity: number;
  fogColorR: number;
  fogColorG: number;
  fogColorB: number;
  toneMappingExposure: number;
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
  environmentPreset,
  // showTheatreEditor is passed to satisfy SceneProps but Theatre activation
  // is handled internally by useTheatreValues via isDev + sheet singleton
  onBuildingClick,
  onBuildingHover,
  resetCameraRef,
  glRef,
  zLevels,
  roadWidths,
  materialProps,
  buildingRoughness,
  buildingMetalness,
  skyTurbidity,
  skyRayleigh,
  skyMieCoefficient,
  skyMieDirectionalG,
  cameraFov,
  cameraNear,
  cameraFar,
  orbitMinDistance,
  orbitMaxDistance,
  fogDensity,
  fogColorR,
  fogColorG,
  fogColorB,
  toneMappingExposure,
}) => {
  const { camera, gl, scene } = useThree();

  useEffect(() => {
    if (glRef) glRef.current = gl;
  }, [gl, glRef]);

  // Theatre.js live values — non-null only when editor is active in DEV
  const theatreValues = useTheatreValues();
  const theatreDefaults = getDefaultValues();

  // Effective values: Theatre when active, store otherwise
  const ambientIntensity = theatreValues?.ambientIntensity ?? theatreDefaults.ambientIntensity;
  const directionalIntensity =
    theatreValues?.directionalIntensity ?? theatreDefaults.directionalIntensity;
  const effectiveSunAngle = theatreValues?.sunAngle ?? sunAngle;
  const effectiveSunElevation = theatreValues?.sunElevation ?? sunElevation;

  const effectiveZLevels: ZLevels = {
    ground: theatreValues?.zGround ?? zLevels.ground,
    parks: theatreValues?.zParks ?? zLevels.parks,
    sea: theatreValues?.zSea ?? zLevels.sea,
    river: theatreValues?.zRiver ?? zLevels.river,
    minorRoads: theatreValues?.zMinorRoads ?? zLevels.minorRoads,
    majorRoads: theatreValues?.zMajorRoads ?? zLevels.majorRoads,
    mainRoads: theatreValues?.zMainRoads ?? zLevels.mainRoads,
    buildingsOffset: theatreValues?.zBuildingsOffset ?? zLevels.buildingsOffset,
  };

  const effectiveRoadWidths: RoadWidths = {
    main: theatreValues?.roadWidthMain ?? roadWidths.main,
    major: theatreValues?.roadWidthMajor ?? roadWidths.major,
    minor: theatreValues?.roadWidthMinor ?? roadWidths.minor,
  };

  const effectiveMaterialProps: TerrainMaterialProps = {
    seaRoughness: theatreValues?.seaRoughness ?? materialProps.seaRoughness,
    seaMetalness: theatreValues?.seaMetalness ?? materialProps.seaMetalness,
    parksRoughness: theatreValues?.parksRoughness ?? materialProps.parksRoughness,
    parksMetalness: theatreValues?.parksMetalness ?? materialProps.parksMetalness,
    riverRoughness: theatreValues?.riverRoughness ?? materialProps.riverRoughness,
    riverMetalness: theatreValues?.riverMetalness ?? materialProps.riverMetalness,
    roadRoughness: theatreValues?.roadRoughness ?? materialProps.roadRoughness,
    roadMetalness: theatreValues?.roadMetalness ?? materialProps.roadMetalness,
  };

  const effectiveBuildingRoughness = theatreValues?.buildingRoughness ?? buildingRoughness;
  const effectiveBuildingMetalness = theatreValues?.buildingMetalness ?? buildingMetalness;
  const effectiveSkyTurbidity = theatreValues?.skyTurbidity ?? skyTurbidity;
  const effectiveSkyRayleigh = theatreValues?.skyRayleigh ?? skyRayleigh;
  const effectiveSkyMieCoefficient = theatreValues?.skyMieCoefficient ?? skyMieCoefficient;
  const effectiveSkyMieDirectionalG = theatreValues?.skyMieDirectionalG ?? skyMieDirectionalG;
  const effectiveCameraFov = theatreValues?.cameraFov ?? cameraFov;
  const effectiveCameraNear = theatreValues?.cameraNear ?? cameraNear;
  const effectiveCameraFar = theatreValues?.cameraFar ?? cameraFar;
  const effectiveOrbitMinDistance = theatreValues?.orbitMinDistance ?? orbitMinDistance;
  const effectiveOrbitMaxDistance = theatreValues?.orbitMaxDistance ?? orbitMaxDistance;
  const effectiveFogDensity = theatreValues?.fogDensity ?? fogDensity;
  const effectiveFogColorR = theatreValues?.fogColorR ?? fogColorR;
  const effectiveFogColorG = theatreValues?.fogColorG ?? fogColorG;
  const effectiveFogColorB = theatreValues?.fogColorB ?? fogColorB;
  const effectiveToneMappingExposure = theatreValues?.toneMappingExposure ?? toneMappingExposure;

  // Environment preset from index (Theatre) or string (store)
  const effectivePreset = theatreValues
    ? (ENVIRONMENT_PRESETS[Math.round(theatreValues.environmentPresetIndex)] ?? 'city')
    : environmentPreset;

  // Camera FOV/clip — imperative update
  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    if (!('fov' in cam)) return;
    cam.fov = effectiveCameraFov;
    cam.near = effectiveCameraNear;
    cam.far = effectiveCameraFar;
    cam.updateProjectionMatrix();
  }, [camera, effectiveCameraFov, effectiveCameraNear, effectiveCameraFar]);

  // Tone mapping exposure
  useEffect(() => {
    gl.toneMappingExposure = effectiveToneMappingExposure;
  }, [gl, effectiveToneMappingExposure]);

  // Fog — FogExp2 when density > 0, otherwise clear
  useEffect(() => {
    if (effectiveFogDensity > 0) {
      scene.fog = new FogExp2(
        new Color(effectiveFogColorR, effectiveFogColorG, effectiveFogColorB),
        effectiveFogDensity,
      );
    } else {
      scene.fog = null;
    }
    return () => {
      scene.fog = null;
    };
  }, [scene, effectiveFogDensity, effectiveFogColorR, effectiveFogColorG, effectiveFogColorB]);

  const buildingColorHex = scheme.buildingColour ?? '#cccccc';
  const groundColor = useMemo(() => new Color(scheme.bgColour ?? '#e8e4df'), [scheme.bgColour]);

  const selectedBuilding = useMemo(
    () => buildings.find(b => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId],
  );
  const hoveredBuilding = useMemo(
    () => buildings.find(b => b.id === hoveredBuildingId) ?? null,
    [buildings, hoveredBuildingId],
  );

  // Sun light position — uses Theatre values when editor active, store values otherwise
  const sunPosition = useMemo(() => {
    const rad = (effectiveSunAngle * Math.PI) / 180;
    const elevRad = (effectiveSunElevation * Math.PI) / 180;
    const dist = 500;
    return new Vector3(
      Math.cos(rad) * Math.cos(elevRad) * dist,
      Math.sin(rad) * Math.cos(elevRad) * dist,
      Math.sin(elevRad) * dist,
    );
  }, [effectiveSunAngle, effectiveSunElevation]);

  // Bounding box center using ALL map data (terrain + buildings) so that
  // a single centerOffset aligns everything correctly.
  // Coordinate system: X right, Y down (canvas 2D), Z up (height).
  const { centerOffset, groundSize } = useMemo(() => {
    let minX = Infinity,
      maxX = -Infinity;
    let minY = Infinity,
      maxY = -Infinity;

    const expandBB = (pts: { x: number; y: number }[]) => {
      for (const p of pts) {
        if (!isFinite(p.x) || !isFinite(p.y)) continue;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    };

    // Include sea polygon — largest boundary, covers full generated area
    if (mapData) {
      expandBB(mapData.seaPolygon);
      expandBB(mapData.coastline);
    }
    // Include buildings as fallback if no mapData
    for (const b of buildings) expandBB(b.footprint);

    if (!isFinite(minX)) {
      return { centerOffset: new Vector3(0, 0, 0), groundSize: 1000 };
    }

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const size = Math.max(maxX - minX, maxY - minY);
    const gs = Math.max(size * 1.2, 500);

    camera.up.set(0, 0, 1);
    camera.position.set(0, -gs * 0.7, gs * 0.6);
    camera.lookAt(0, 0, 0);

    return {
      centerOffset: new Vector3(-cx, -cy, 0),
      groundSize: gs,
    };
  }, [mapData, buildings.length > 0 ? buildings[0].id : null]);

  const cameraTarget = useMemo(() => new Vector3(0, 0, 0), []);

  // Register reset callback for HUD button
  (resetCameraRef as React.MutableRefObject<(() => void) | null>).current = () => {
    camera.up.set(0, 0, 1);
    camera.position.set(0, -groundSize * 0.7, groundSize * 0.6);
    camera.lookAt(0, 0, 0);
  };

  return (
    <>
      <ambientLight intensity={ambientIntensity} />
      <directionalLight
        position={[sunPosition.x, sunPosition.y, sunPosition.z]}
        intensity={directionalIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[
            -groundSize / 2,
            groundSize / 2,
            groundSize / 2,
            -groundSize / 2,
            0.1,
            groundSize * 2,
          ]}
        />
      </directionalLight>

      {/* Sky based on sun position and atmosphere params */}
      <Sky
        sunPosition={[sunPosition.x, sunPosition.y, sunPosition.z]}
        turbidity={effectiveSkyTurbidity}
        rayleigh={effectiveSkyRayleigh}
        mieCoefficient={effectiveSkyMieCoefficient}
        mieDirectionalG={effectiveSkyMieDirectionalG}
        distance={45000}
      />

      {/* Terrain + ground + highlights in a group centered at origin */}
      <group position={centerOffset}>
        {/* Ground plane just below terrain layers */}
        <mesh position={[0, 0, effectiveZLevels.ground]} receiveShadow>
          <planeGeometry args={[groundSize * 1.5, groundSize * 1.5]} />
          <meshLambertMaterial color={groundColor} />
        </mesh>

        <TerrainMeshes
          mapData={mapData}
          scheme={scheme}
          zLevels={effectiveZLevels}
          roadWidths={effectiveRoadWidths}
          materialProps={effectiveMaterialProps}
        />

        <BuildingHighlights
          selectedBuilding={selectedBuilding}
          hoveredBuilding={hoveredBuilding}
          colorHex={buildingColorHex}
        />
      </group>

      {/* InstancedBuildings adds itself imperatively to scene via useThree().scene
          to avoid StrictMode double-mount GPU leaks. centerOffset is applied
          directly to mesh.position so it aligns with the terrain group above. */}
      <InstancedBuildings
        buildings={buildings}
        colorHex={buildingColorHex}
        centerOffset={centerOffset}
        zOffset={effectiveZLevels.buildingsOffset}
        roughness={effectiveBuildingRoughness}
        metalness={effectiveBuildingMetalness}
        onInstanceClick={onBuildingClick}
        onInstanceHover={onBuildingHover}
      />

      <CameraControls
        mode={cameraMode}
        target={cameraTarget}
        minDistance={effectiveOrbitMinDistance}
        maxDistance={effectiveOrbitMaxDistance}
      />

      <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
        <GizmoViewport axisColors={['#ff4060', '#40ff80', '#4080ff']} labelColor="white" />
      </GizmoHelper>

      <Environment
        preset={
          effectivePreset as
            | 'apartment'
            | 'city'
            | 'dawn'
            | 'forest'
            | 'lobby'
            | 'night'
            | 'park'
            | 'studio'
            | 'sunset'
            | 'warehouse'
        }
      />
    </>
  );
};

// ============================================================================
// Props & Component
// ============================================================================

export interface MapCanvas3DProps {
  onBuildingClick?: (buildingId: string) => void;
}

export const MapCanvas3D: FC<MapCanvas3DProps> = ({ onBuildingClick }) => {
  const buildings = useCitiesStore(s => s.buildings);
  const mapData = useCitiesStore(s => s.mapData);
  const selectedBuildingId = useCitiesStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const colorSchemeId = useCitiesStore(s => s.colorSchemeId);
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const environmentPreset = useCitiesStore(s => s.environmentPreset);
  const showPerfOverlay = useCitiesStore(s => s.showPerfOverlay);
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const hoverBuilding = useCitiesStore(s => s.hoverBuilding);

  // Z Layers
  const zGround = useCitiesStore(s => s.zGround);
  const zParks = useCitiesStore(s => s.zParks);
  const zSea = useCitiesStore(s => s.zSea);
  const zRiver = useCitiesStore(s => s.zRiver);
  const zMinorRoads = useCitiesStore(s => s.zMinorRoads);
  const zMajorRoads = useCitiesStore(s => s.zMajorRoads);
  const zMainRoads = useCitiesStore(s => s.zMainRoads);
  const zBuildingsOffset = useCitiesStore(s => s.zBuildingsOffset);

  // Road Widths
  const roadWidthMain = useCitiesStore(s => s.roadWidthMain);
  const roadWidthMajor = useCitiesStore(s => s.roadWidthMajor);
  const roadWidthMinor = useCitiesStore(s => s.roadWidthMinor);

  // Materials
  const buildingRoughness = useCitiesStore(s => s.buildingRoughness);
  const buildingMetalness = useCitiesStore(s => s.buildingMetalness);
  const seaRoughness = useCitiesStore(s => s.seaRoughness);
  const seaMetalness = useCitiesStore(s => s.seaMetalness);
  const parksRoughness = useCitiesStore(s => s.parksRoughness);
  const parksMetalness = useCitiesStore(s => s.parksMetalness);
  const riverRoughness = useCitiesStore(s => s.riverRoughness);
  const riverMetalness = useCitiesStore(s => s.riverMetalness);
  const roadRoughness = useCitiesStore(s => s.roadRoughness);
  const roadMetalness = useCitiesStore(s => s.roadMetalness);

  // Sky
  const skyTurbidity = useCitiesStore(s => s.skyTurbidity);
  const skyRayleigh = useCitiesStore(s => s.skyRayleigh);
  const skyMieCoefficient = useCitiesStore(s => s.skyMieCoefficient);
  const skyMieDirectionalG = useCitiesStore(s => s.skyMieDirectionalG);

  // Camera
  const cameraFov = useCitiesStore(s => s.cameraFov);
  const cameraNear = useCitiesStore(s => s.cameraNear);
  const cameraFar = useCitiesStore(s => s.cameraFar);
  const orbitMinDistance = useCitiesStore(s => s.orbitMinDistance);
  const orbitMaxDistance = useCitiesStore(s => s.orbitMaxDistance);

  // Post-processing
  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogColorR = useCitiesStore(s => s.fogColorR);
  const fogColorG = useCitiesStore(s => s.fogColorG);
  const fogColorB = useCitiesStore(s => s.fogColorB);
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const vignetteIntensity = useCitiesStore(s => s.vignetteIntensity);
  const vignetteOffset = useCitiesStore(s => s.vignetteOffset);

  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const resetCameraRef = useRef<(() => void) | null>(null);
  const glRef = useRef<WebGLRenderer | null>(null);

  const scheme = COLOUR_SCHEMES[colorSchemeId] ?? COLOUR_SCHEMES['default'];

  const zLevels: ZLevels = {
    ground: zGround,
    parks: zParks,
    sea: zSea,
    river: zRiver,
    minorRoads: zMinorRoads,
    majorRoads: zMajorRoads,
    mainRoads: zMainRoads,
    buildingsOffset: zBuildingsOffset,
  };

  const roadWidths: RoadWidths = {
    main: roadWidthMain,
    major: roadWidthMajor,
    minor: roadWidthMinor,
  };

  const materialProps: TerrainMaterialProps = {
    seaRoughness,
    seaMetalness,
    parksRoughness,
    parksMetalness,
    riverRoughness,
    riverMetalness,
    roadRoughness,
    roadMetalness,
  };

  return (
    <>
      {/* Theatre UI control - OUTSIDE Canvas, controls panel visibility */}
      <TheatreEditorProvider />

      <SceneInspectorLayout>
        <Hud
          mode={cameraMode}
          onModeChange={setCameraMode}
          onResetCamera={() => resetCameraRef.current?.()}
        />

        {showPerfOverlay && <PerfOverlay gl={glRef.current} />}


        {/* Vignette overlay — CSS radial-gradient, outside Canvas, zero-cost */}
        {vignetteIntensity > 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 5,
              background: `radial-gradient(ellipse at center, transparent ${Math.round(vignetteOffset * 100)}%, rgba(0,0,0,${vignetteIntensity}) 100%)`,
            }}
          />
        )}

        {/* Camera initial position set in Scene.useMemo when buildings load.
            up=[0,0,1] so Z is visually "up" — correct for XY=map plane, Z=height.
            far=10000 ensures the entire city is visible from distance. */}
        <Canvas
          camera={{ position: [0, -500, 600], fov: 45, up: [0, 0, 1], far: 10000 }}
          style={{ width: '100%', height: '100%' }}
          dpr={[1, 2]}
          shadows
          gl={{ preserveDrawingBuffer: true }}
        >
          {/* Preload all assets (including environment HDRIs) for smooth transitions */}
          <Preload all />
          {/* TheatreEditorSheetProvider - SheetProvider context for R3F Theatre */}
          <TheatreEditorSheetProvider>
            <Suspense fallback={null}>
              <Scene
                buildings={buildings}
                mapData={mapData}
                scheme={scheme}
                selectedBuildingId={selectedBuildingId}
                hoveredBuildingId={hoveredBuildingId}
                cameraMode={cameraMode}
                sunAngle={sunAngle}
                sunElevation={sunElevation}
                environmentPreset={environmentPreset}
                showTheatreEditor={showTheatreEditor}
                onBuildingClick={onBuildingClick}
                onBuildingHover={hoverBuilding}
                resetCameraRef={resetCameraRef}
                glRef={glRef}
                zLevels={zLevels}
                roadWidths={roadWidths}
                materialProps={materialProps}
                buildingRoughness={buildingRoughness}
                buildingMetalness={buildingMetalness}
                skyTurbidity={skyTurbidity}
                skyRayleigh={skyRayleigh}
                skyMieCoefficient={skyMieCoefficient}
                skyMieDirectionalG={skyMieDirectionalG}
                cameraFov={cameraFov}
                cameraNear={cameraNear}
                cameraFar={cameraFar}
                orbitMinDistance={orbitMinDistance}
                orbitMaxDistance={orbitMaxDistance}
                fogDensity={fogDensity}
                fogColorR={fogColorR}
                fogColorG={fogColorG}
                fogColorB={fogColorB}
                toneMappingExposure={toneMappingExposure}
              />
            </Suspense>
          </TheatreEditorSheetProvider>
        </Canvas>
      </SceneInspectorLayout>
    </>
  );
};
