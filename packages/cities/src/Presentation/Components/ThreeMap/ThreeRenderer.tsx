/**
 * ThreeRenderer — R3F + drei renderer for the Three.js city view
 *
 * Replaces the vanilla Three.js ThreeRenderer with a declarative
 * @react-three/fiber Canvas and @react-three/drei components.
 *
 * MeshAdapter is now REACTIVE — accepts hovered/selected/scannerActive as
 * props instead of mutating materials imperatively. This is the root fix
 * (FASE 0) that unblocks hover visual, scanner, and sceneNode lights.
 */
import { type FC, useRef, useEffect, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeElement } from '@react-three/fiber';
import { OrbitControls, Sky, ContactShadows } from '@react-three/drei';
import { EffectComposer, SSAO, Bloom } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBuildingScannerMaterial } from '../../Effects/buildingScannerMaterial';
import {
  createMergedBuildingMaterial,
  updateMergedSelection,
  setMergedScannerParams,
} from '../../Effects/mergedBuildingMaterial';
import { useCameraControl } from '../../Hooks/useCameraControl';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { SceneGraphSnapshot } from './SceneGraphSnapshot';
import { CAMERA_CONSTRAINTS } from '../../../Shared/Constants';

// R3F JSX types for three.js elements
declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      ambientLight: ThreeElement<typeof THREE.AmbientLight>;
      directionalLight: ThreeElement<typeof THREE.DirectionalLight>;
      pointLight: ThreeElement<typeof THREE.PointLight>;
      group: ThreeElement<typeof THREE.Group>;
      mesh: ThreeElement<typeof THREE.Mesh>;
      meshStandardMaterial: ThreeElement<typeof THREE.MeshStandardMaterial>;
      meshBasicMaterial: ThreeElement<typeof THREE.MeshBasicMaterial>;
      bufferGeometry: ThreeElement<typeof THREE.BufferGeometry>;
      bufferAttribute: ThreeElement<typeof THREE.BufferAttribute>;
      lineSegments: ThreeElement<typeof THREE.LineSegments>;
      lineBasicMaterial: ThreeElement<typeof THREE.LineBasicMaterial>;
      shaderMaterial: ThreeElement<typeof THREE.ShaderMaterial>;
      hemisphereLight: ThreeElement<typeof THREE.HemisphereLight>;
      primitive: any;
    }
  }
}

// ============================================================================
// Types
// ============================================================================

export interface ScannerParams {
  scanColor: string;
  scanSpeed: number;
  dotColor: string;
  dotDensity: number;
  dotOpacity: number;
  /**
   * Vertical range of the sweep, shared across all buildings so they all
   * complete the cycle at the same time (= tallest building in the city).
   * When set, ScannerMesh ignores per-building height for the sweep extent.
   */
  cityMaxHeight?: number;
}

export interface ThreeRendererProps {
  sceneObjects?: THREE.Object3D[];
  /** Called when a building is hovered — passes building ID or null */
  onBuildingHover?: (buildingId: string | null) => void;
  /** Called when a building is clicked — passes building ID */
  onBuildingClick?: (buildingId: string) => void;
  /** Called when a building is double-clicked — passes building ID (for fly-to) */
  onBuildingDoubleClick?: (buildingId: string) => void;
  /** Called on canvas double-click or click on empty space — deselects current building */
  onCanvasDoubleClick?: () => void;
  /** Sky configuration — enables Preetham atmospheric sky when provided */
  sky?: {
    sunPosition: THREE.Vector3;
    turbidity?: number;
    rayleigh?: number;
    mieCoefficient?: number;
    mieDirectionalG?: number;
  } | null;
  /** Dynamic lighting configuration */
  lights?: {
    ambient?: { color: string; intensity: number } | null;
    directional?: { color: string; intensity: number; position: THREE.Vector3 } | null;
  };
  /** Receives the OrbitControls instance once created (for zoom buttons etc.) */
  cameraControlsRef?: React.MutableRefObject<OrbitControlsImpl | null>;
  /** Fog configuration — uses THREE.FogExp2, toggled on/off via enabled */
  fog?: { enabled: boolean; color: string; density: number } | null;
  /** Tone mapping settings — currently only exposure is applied */
  toneMapping?: { exposure: number };
  /** Directional light shadow configuration */
  shadowConfig?: { enabled: boolean; mapSize: number; bias: number; pcfRadius?: number };
  /** Scene background hex color (e.g. '#1a1a2e'). Null/undefined keeps the default. */
  sceneBackground?: string | null;
  /** When set, smoothly animates camera to look at this world position */
  flyToTarget?: THREE.Vector3 | null;
  /** Enable auto-rotation of the orbit camera */
  autoRotate?: boolean;

  // ── Reactive props (FASE 0: Material Reactivity) ───────────────────────
  /** Currently hovered building ID (from store) */
  hoveredBuildingId?: string | null;
  /** Currently selected building ID (from store) */
  selectedBuildingId?: string | null;
  /** Whether scanner effect is active (whole-city mode) */
  scannerActive?: boolean;
  /** Scanner effect parameters */
  scannerParams?: ScannerParams;
  /** Opacity for unselected buildings when a selection is active (default: 0.15) */
  unselectedOpacity?: number;
}

// ============================================================================
// Internal components (must live inside <Canvas> to access R3F hooks)
// ============================================================================

function SceneBackground({ color }: { color?: string | null }) {
  const { scene } = useThree();
  useEffect(() => {
    if (color) (scene.background as THREE.Color | null)?.set(color);
  }, [color, scene]);
  return null;
}

/** Reactively applies renderer-level settings from the store (tone mapping, shadow map type). */
function RendererSettings() {
  const { gl } = useThree();
  const toneMappingType = useCitiesStore(s => s.toneMappingType);
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const shadowMapType = useCitiesStore(s => s.shadowMapType);
  useEffect(() => {
    gl.toneMapping = toneMappingType as THREE.ToneMapping;
    gl.toneMappingExposure = toneMappingExposure;
  }, [gl, toneMappingType, toneMappingExposure]);
  useEffect(() => {
    gl.shadowMap.type = shadowMapType as THREE.ShadowMapType;
    gl.shadowMap.needsUpdate = true;
  }, [gl, shadowMapType]);
  return null;
}

function SceneFog({ fog }: { fog?: ThreeRendererProps['fog'] }) {
  const { scene } = useThree();
  useEffect(() => {
    if (fog?.enabled) {
      // eslint-disable-next-line react-hooks/immutability
      scene.fog = new THREE.FogExp2(
        new THREE.Color(fog.color),
        fog.density,
      ) as unknown as typeof scene.fog;
    } else {
      scene.fog = null;
    }
  }, [fog?.enabled, fog?.color, fog?.density, scene]);
  return null;
}

/**
 * CameraController — Calls useCameraControl hook (must be inside <Canvas>).
 * Handles fly-to, orbit, cooldown, and user interruption.
 */
function CameraController({ flyToTarget }: { flyToTarget?: THREE.Vector3 | null }) {
  useCameraControl(flyToTarget ?? null, {
    cooldownMs: 4000,
    enableOrbitAfterFlyto: false,
  });
  return null;
}

/**
 * ScannerMesh — R3F component that renders a building with scanner ShaderMaterial.
 * Handles its own uTime update via useFrame.
 */
const ScannerMesh: React.FC<{
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  scannerParams: ScannerParams;
  buildingHeight: number;
  opacity?: number;
  onClick?: (...args: any[]) => void;
  onPointerMove?: (...args: any[]) => void;
  onPointerOut?: (...args: any[]) => void;
}> = ({
  mesh,
  geometry,
  scannerParams,
  buildingHeight,
  opacity = 1,
  onClick,
  onPointerMove,
  onPointerOut,
}) => {
  const scannerMat = useMemo(() => {
    const mat = createBuildingScannerMaterial();
    mat.uniforms.uEnabled.value = 1;
    mat.uniforms.uScanColor.value = new THREE.Color(scannerParams.scanColor);
    mat.uniforms.uScanSpeed.value = scannerParams.scanSpeed;
    mat.uniforms.uDotColor.value = new THREE.Color(scannerParams.dotColor);
    mat.uniforms.uDotDensity.value = scannerParams.dotDensity;
    mat.uniforms.uDotOpacity.value = scannerParams.dotOpacity;
    mat.uniforms.uBuildingHeight.value = buildingHeight;
    // Sweep range is the tallest building in the city, so every mesh
    // finishes the cycle at the same time and restarts from the ground.
    mat.uniforms.uScanRangeMax.value =
      scannerParams.cityMaxHeight && scannerParams.cityMaxHeight > 0
        ? scannerParams.cityMaxHeight
        : buildingHeight * 1.1;
    return mat;
  }, [
    scannerParams.scanColor,
    scannerParams.scanSpeed,
    scannerParams.dotColor,
    scannerParams.dotDensity,
    scannerParams.dotOpacity,
    scannerParams.cityMaxHeight,
    buildingHeight,
  ]);

  useFrame((_, delta) => {
    if (scannerMat.uniforms.uTime) {
      // eslint-disable-next-line react-hooks/immutability
      scannerMat.uniforms.uTime.value += delta;
    }
  });

  // Keep uOpacity in sync without rebuilding the material on every change
  useEffect(() => {
    if (scannerMat.uniforms.uOpacity) {
      scannerMat.uniforms.uOpacity.value = opacity;
    }
  }, [opacity, scannerMat]);

  return (
    <mesh
      geometry={geometry}
      position={mesh.position.toArray() as any}
      rotation={[mesh.rotation.x, mesh.rotation.y, mesh.rotation.z] as any}
      scale={mesh.scale.toArray() as any}
      {...({ onClick, onPointerMove, onPointerOut } as any)}
      userData={mesh.userData}
      castShadow={mesh.castShadow}
      receiveShadow={mesh.receiveShadow}
    >
      {/* Attach the ShaderMaterial directly via primitive */}
      <primitive object={scannerMat} attach="material" />
    </mesh>
  );
};

/**
 * MergedBuildingMesh — R3F component that renders the merged building geometry
 * with a ShaderMaterial that supports scanner, selection dimming, and hover.
 *
 * Raycaster reads buildingId from the vertex attribute of the intersected face
 * (instead of userData) since all buildings are in one mesh.
 *
 * Manages its own uTime via useFrame for scanner animation.
 */
const MergedBuildingMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  idMap: string[];
  hoveredBuildingId?: string | null;
  selectedBuildingId?: string | null;
  scannerActive?: boolean;
  scannerParams?: ScannerParams;
  unselectedOpacity: number;
  onClick?: (...args: any[]) => void;
  onDoubleClick?: (...args: any[]) => void;
  onPointerMove?: (...args: any[]) => void;
  onPointerOut?: (...args: any[]) => void;
}> = ({
  geometry,
  idMap,
  hoveredBuildingId,
  selectedBuildingId,
  scannerActive,
  scannerParams,
  unselectedOpacity,
  onClick,
  onDoubleClick,
  onPointerMove,
  onPointerOut,
}) => {
  // Create the merged ShaderMaterial once
  const mergedMat = useMemo(() => createMergedBuildingMaterial(), []);

  // Read sun state from store directly — avoids prop drilling through SceneObjectAdapter
  const storeSunAngle = useCitiesStore(s => s.sunAngle);
  const storeSunElevation = useCitiesStore(s => s.sunElevation);
  const storeSunColor = useCitiesStore(s => s.sunColor);
  const storeAmbientIntensity = useCitiesStore(s => s.ambientIntensity);

  // ── Reactive uniforms: selection / hover ───────────────────────────────
  useEffect(() => {
    updateMergedSelection(
      mergedMat,
      selectedBuildingId ?? null,
      hoveredBuildingId ?? null,
      idMap,
      unselectedOpacity,
    );
  }, [mergedMat, selectedBuildingId, hoveredBuildingId, idMap, unselectedOpacity]);

  // ── Reactive uniforms: sun direction / color / ambient ────────────────
  useEffect(() => {
    const u = mergedMat.uniforms as unknown as import('../../../Presentation/Effects/mergedBuildingMaterial').MergedBuildingUniforms;
    const [sx, sy, sz] = SunCalculationService.getSunDirection(
      storeSunAngle ?? 180,
      storeSunElevation ?? 50,
    );
    u.uSunDir.value.set(sx, sy, sz);
    if (storeSunColor) u.uSunColor.value.set(storeSunColor);
    u.uAmbientStrength.value = storeAmbientIntensity ?? 0.3;
  }, [mergedMat, storeSunAngle, storeSunElevation, storeSunColor, storeAmbientIntensity]);

  // ── Reactive uniforms: scanner params ──────────────────────────────────
  useEffect(() => {
    if (scannerActive) {
      mergedMat.uniforms.uEnabled.value = 1;
      if (scannerParams) {
        setMergedScannerParams(mergedMat, scannerParams);
      }
    } else {
      mergedMat.uniforms.uEnabled.value = 0;
    }
  }, [mergedMat, scannerActive, scannerParams]);

  // ── Scanner time animation ─────────────────────────────────────────────
  const timeRef = useRef(0);
  useFrame((_, delta) => {
    if (scannerActive) {
      timeRef.current += delta;
      mergedMat.uniforms.uTime.value = timeRef.current;
    }
  });

  return (
    <mesh
      geometry={geometry}
      {...({ onClick, onDoubleClick, onPointerMove, onPointerOut } as any)}
      userData={{ isMergedBuildings: true, idMap }}
      castShadow
      receiveShadow
    >
      <primitive object={mergedMat} attach="material" />
    </mesh>
  );
};

/**
 * MeshAdapter — Converts a THREE.Mesh to native R3F JSX elements.
 *
 * REACTIVE: accepts hovered/selected/scannerActive as props and renders
 * conditionally. No imperative material mutations.
 *
 * selected:
 *   - true  → this IS the selected building (full opacity)
 *   - false → there IS a selection, this mesh isn't it (dimmed)
 *   - null  → no selection context (render at full opacity, for non-buildings)
 *
 * When scannerActive is true, renders ScannerMesh (uses key-based remount).
 * When hovered, sets emissive highlight on meshStandardMaterial.
 */
const MeshAdapter: React.FC<{
  mesh: THREE.Mesh;
  hovered: boolean;
  selected: boolean | null;
  scannerActive: boolean;
  scannerParams?: ScannerParams;
  unselectedOpacity: number;
  onClick?: (...args: any[]) => void;
  onPointerMove?: (...args: any[]) => void;
  onPointerOut?: (...args: any[]) => void;
}> = ({
  mesh,
  hovered,
  selected,
  scannerActive,
  scannerParams,
  unselectedOpacity,
  onClick,
  onPointerMove,
  onPointerOut,
}) => {
  const geometry = useMemo(() => mesh.geometry.clone(), [mesh.geometry]);
  const origMat = mesh.material as THREE.MeshStandardMaterial;
  const buildingHeight = (mesh.userData.buildingHeight as number) ?? 20;

  // Hooks MUST be before any conditional return (React rules)
  // Cache baseOpacity once — don't read origMat.opacity which gets mutated by sceneNodes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const baseOpacity = useMemo(() => origMat.opacity ?? 1, []);
  // Normal mode: include selection dimming reactively
  //   selected=true  → this IS the selected building (full opacity)
  //   selected=false → there IS a selection, dim this one
  //   selected=null  → no selection context (full opacity, for non-buildings / no-selection)
  const selectionDim = selected === false ? unselectedOpacity : 1;
  const hoverEffect = hovered ? 0.45 : 1;
  const effectiveOpacity = baseOpacity * selectionDim * hoverEffect;
  // Scanner mode opacity: selected building → 0.9, others → 0.85,
  // no-selection (scanner via Theatre toggle) → 1.
  const scannerOpacity = selected === true ? 0.9 : selected === false ? 0.85 : 1;
  const matRef = useRef<THREE.MeshStandardMaterial>(null!);
  useEffect(() => {
    if (matRef.current) {
      matRef.current.opacity = effectiveOpacity;
      matRef.current.transparent = effectiveOpacity < 1 || origMat.transparent;
      matRef.current.needsUpdate = true;
    }
  }, [effectiveOpacity, origMat.transparent]);

  // ── Scanner mode ──────────────────────────────────────────────────────
  if (scannerActive) {
    return (
      <ScannerMesh
        key={`scanner-${mesh.uuid}`}
        mesh={mesh}
        geometry={geometry}
        scannerParams={
          scannerParams ?? {
            scanColor: '#00ccff',
            scanSpeed: 0.7,
            dotColor: '#436e84',
            dotDensity: 0.33,
            dotOpacity: 0.8,
          }
        }
        buildingHeight={buildingHeight}
        opacity={scannerOpacity}
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
      />
    );
  }

  // ── Normal mode ───────────────────────────────────────────────────────
  return (
    <mesh
      geometry={geometry}
      position={mesh.position.toArray() as any}
      rotation={[mesh.rotation.x, mesh.rotation.y, mesh.rotation.z] as any}
      scale={mesh.scale.toArray() as any}
      {...({
        onClick: onClick as any,
        onPointerMove: onPointerMove as any,
        onPointerOut: onPointerOut as any,
      } as any)}
      userData={mesh.userData}
      castShadow={mesh.castShadow}
      receiveShadow={mesh.receiveShadow}
    >
      <meshStandardMaterial
        ref={matRef}
        color={origMat.color}
        opacity={effectiveOpacity}
        transparent={effectiveOpacity < 1 || origMat.transparent}
        roughness={origMat.roughness}
        metalness={origMat.metalness}
        side={origMat.side}
        wireframe={origMat.wireframe}
      />
    </mesh>
  );
};

/**
 * LineAdapter — Converts THREE.LineSegments (roads) to native R3F JSX.
 */
const LineAdapter: React.FC<{ line: THREE.LineSegments }> = ({ line }) => {
  const geometry = line.geometry;
  const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  const idxAttr = geometry.index;
  const mat = line.material as THREE.LineBasicMaterial;

  if (!posAttr) return null;

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[posAttr.array, posAttr.itemSize]}
          count={posAttr.count}
        />
        {idxAttr && (
          <bufferAttribute
            attach="index"
            args={[idxAttr.array, idxAttr.itemSize]}
            count={idxAttr.count}
          />
        )}
      </bufferGeometry>
      <lineBasicMaterial color={mat.color} transparent={mat.transparent} opacity={mat.opacity} />
    </lineSegments>
  );
};

/**
 * DirectionalLightAdapter — Renders a THREE.DirectionalLight as R3F JSX and
 * forces shadow camera matrix updates when the light position changes.
 *
 * Three.js does not automatically update the shadow camera's world matrix
 * when the directional light position changes. Without this, shadows appear
 * to "freeze" at the initial sun position even as the light moves.
 */
const DirectionalLightAdapter: React.FC<{ dl: THREE.DirectionalLight }> = ({ dl }) => {
  const lightRef = useRef<THREE.DirectionalLight>(null!);

  // Read shadow settings from the store (controlled via Theatre)
  const shadowsEnabled = useCitiesStore(s => {
    const node = s.sceneNodes.find(n => n.schemaType === 'shadow-settings');
    return (node?.values?.enabled as boolean) ?? true;
  });
  const shadowMapSize = useCitiesStore(s => {
    const node = s.sceneNodes.find(n => n.schemaType === 'shadow-settings');
    return Number((node?.values?.mapSize as string) ?? '2048');
  });
  const shadowBias = useCitiesStore(s => {
    const node = s.sceneNodes.find(n => n.schemaType === 'shadow-settings');
    return (node?.values?.bias as number) ?? 0.005;
  });
  const pcfRadius = useCitiesStore(s => {
    const node = s.sceneNodes.find(n => n.schemaType === 'shadow-settings');
    return (node?.values?.pcfRadius as number) ?? 3;
  });

  // Force shadow map recreation when resolution changes
  useEffect(() => {
    if (lightRef.current && dl.castShadow && shadowsEnabled) {
      const sm = lightRef.current.shadow.map as unknown as
        | { dispose: () => void; needsUpdate?: boolean }
        | undefined;
      sm?.dispose?.();
      lightRef.current.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      if (sm) sm.needsUpdate = true;
    }
  }, [shadowMapSize, shadowsEnabled, dl.castShadow]);

  // Force shadow camera to follow the light whenever its position changes
  useEffect(() => {
    if (lightRef.current && dl.castShadow && shadowsEnabled) {
      lightRef.current.target.updateMatrixWorld();
      lightRef.current.shadow.camera.updateProjectionMatrix();
    }
  }, [dl.position.x, dl.position.y, dl.position.z, dl.castShadow, shadowsEnabled]);

  return (
    <directionalLight
      ref={lightRef}
      color={dl.color}
      intensity={dl.intensity}
      position={dl.position.toArray() as any}
      castShadow={dl.castShadow && shadowsEnabled}
      shadow-mapSize-width={shadowMapSize}
      shadow-mapSize-height={shadowMapSize}
      shadow-bias={shadowBias}
      shadow-radius={pcfRadius}
      shadow-camera-near={1}
      shadow-camera-far={2000}
      shadow-camera-left={-1000}
      shadow-camera-right={1000}
      shadow-camera-top={1000}
      shadow-camera-bottom={-1000}
    />
  );
};

/**
 * SceneObjectAdapter — Recursive dispatcher that renders any THREE.Object3D
 * as native R3F JSX based on its type.
 *
 * Now passes hovered/selected/scannerActive to MeshAdapter for buildings.
 */
function SceneObjectAdapter({
  object,
  hoveredBuildingId,
  selectedBuildingId,
  scannerActive,
  scannerParams,
  unselectedOpacity,
  onClick,
  onDoubleClick,
  onPointerMove,
  onPointerOut,
}: {
  object: THREE.Object3D;
  hoveredBuildingId?: string | null;
  selectedBuildingId?: string | null;
  scannerActive?: boolean;
  scannerParams?: ScannerParams;
  unselectedOpacity: number;
  onClick?: (e: {
    intersections: { object: THREE.Object3D }[];
    stopPropagation: () => void;
  }) => void;
  onDoubleClick?: (e: {
    intersections: { object: THREE.Object3D }[];
    stopPropagation: () => void;
  }) => void;
  onPointerMove?: (e: {
    intersections: { object: THREE.Object3D }[];
    stopPropagation: () => void;
  }) => void;
  onPointerOut?: () => void;
}) {
  // Group → recurse into children
  if (object.type === 'Group') {
    return (
      <group>
        {object.children.map(child => (
          <SceneObjectAdapter
            key={child.uuid}
            object={child}
            hoveredBuildingId={hoveredBuildingId}
            selectedBuildingId={selectedBuildingId}
            scannerActive={scannerActive}
            scannerParams={scannerParams}
            unselectedOpacity={unselectedOpacity}
            onClick={onClick}
            onDoubleClick={onDoubleClick}
            onPointerMove={onPointerMove}
            onPointerOut={onPointerOut}
          />
        ))}
      </group>
    );
  }

  // Merged building mesh → render with MergedBuildingMesh (uses vertex attribute raycaster)
  if (object instanceof THREE.Mesh && object.userData.isMergedBuildings) {
    const geometry = object.geometry;
    const idMap = object.userData.idMap as string[] | undefined;
    if (!idMap) return null;

    return (
      <MergedBuildingMesh
        geometry={geometry}
        idMap={idMap}
        hoveredBuildingId={hoveredBuildingId}
        selectedBuildingId={selectedBuildingId}
        scannerActive={scannerActive}
        scannerParams={scannerParams}
        unselectedOpacity={unselectedOpacity}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
      />
    );
  }

  // Mesh with buildingId → MeshAdapter with interaction events + reactive state
  if (object instanceof THREE.Mesh && object.userData.buildingId) {
    const bid = object.userData.buildingId as string;
    const isHovered = hoveredBuildingId === bid;
    const isSelected = selectedBuildingId != null ? selectedBuildingId === bid : false;
    // selected=true means this IS the selected building
    // selected=false means there IS a selection but this isn't it (dim it)
    // selected=null means no selection at all (full opacity)
    const selectedState = selectedBuildingId == null ? null : isSelected;
    // Scanner: whole-city (from Theatre) only, no hover scanner
    const meshScannerActive = !!scannerActive;

    return (
      <MeshAdapter
        mesh={object}
        hovered={isHovered}
        selected={selectedState}
        scannerActive={meshScannerActive}
        scannerParams={scannerParams}
        unselectedOpacity={unselectedOpacity}
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
      />
    );
  }

  // Mesh without buildingId (parks, river, sea, ground) → MeshAdapter without events
  if (object instanceof THREE.Mesh) {
    return (
      <MeshAdapter
        mesh={object}
        hovered={false}
        selected={null}
        scannerActive={false}
        unselectedOpacity={1}
      />
    );
  }

  // LineSegments (roads)
  if (object instanceof THREE.LineSegments) {
    return <LineAdapter line={object} />;
  }

  // Light objects (point-light, camera-light, sun-light from sceneNodes)
  if (object instanceof THREE.PointLight) {
    const pl = object;
    return (
      <pointLight
        color={pl.color}
        intensity={pl.intensity}
        distance={pl.distance}
        decay={pl.decay}
        position={pl.position.toArray() as any}
      />
    );
  }
  if (object instanceof THREE.DirectionalLight) {
    const dl = object;
    return <DirectionalLightAdapter dl={dl} />;
  }
  if (object instanceof THREE.SpotLight) {
    return <primitive object={object} />;
  }
  if (object instanceof THREE.RectAreaLight) {
    return <primitive object={object} />;
  }
  if (object instanceof THREE.HemisphereLight) {
    const hl = object;
    return (
      <hemisphereLight
        color={hl.color}
        groundColor={hl.groundColor}
        intensity={hl.intensity}
      />
    );
  }

  return null;
}

/**
 * ControlsBridge — creates OrbitControls and bridges the ref to the parent
 */
function ControlsBridge({
  cameraControlsRef,
  autoRotate,
}: {
  cameraControlsRef?: ThreeRendererProps['cameraControlsRef'];
  autoRotate?: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null!) as any;

  useEffect(() => {
    if (cameraControlsRef && controlsRef.current) {
      cameraControlsRef.current = controlsRef.current;
    }
    return () => {
      if (cameraControlsRef) cameraControlsRef.current = null;
    };
  }, [cameraControlsRef]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.1}
      minDistance={CAMERA_CONSTRAINTS.MIN_DISTANCE}
      maxDistance={CAMERA_CONSTRAINTS.MAX_DISTANCE}
      minPolarAngle={0}
      maxPolarAngle={THREE.MathUtils.degToRad(CAMERA_CONSTRAINTS.MAX_POLAR_DEG)}
      autoRotate={autoRotate}
      autoRotateSpeed={2.0}
      makeDefault
    />
  );
}

// ============================================================================
// ShadowDirLight — Directional light with useFrame to keep the shadow camera
// synced to the sun position as the day/night cycle progresses.
// Without this, Three.js won't update the shadow camera's world matrix
// reactively and shadows would appear frozen.
// ============================================================================
const ShadowDirLight: React.FC<{
  color: THREE.Color;
  intensity: number;
  position: [number, number, number];
  shadowMapSize?: number;
  shadowBias?: number;
  shadowNormalBias?: number;
  shadowsEnabled?: boolean;
  pcfRadius?: number;
}> = ({
  color,
  intensity,
  position,
  shadowMapSize = 2048,
  shadowBias = 0.005,
  shadowNormalBias = 0,
  shadowsEnabled = true,
  pcfRadius = 3,
}) => {
  const lightRef = useRef<THREE.DirectionalLight>(null!);

  // Force shadow map recreation when resolution changes
  useEffect(() => {
    if (lightRef.current && shadowsEnabled) {
      const sm = lightRef.current.shadow.map as unknown as
        | { dispose: () => void; needsUpdate?: boolean }
        | undefined;
      sm?.dispose?.();
      lightRef.current.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      if (sm) sm.needsUpdate = true;
    }
  }, [shadowMapSize, shadowsEnabled]);

  // Every frame, ensure the shadow camera is positioned at the light's
  // current world position. This lets shadows follow the moving sun.

  useFrame(() => {
    if (lightRef.current) {
      lightRef.current.target.updateMatrixWorld();
      lightRef.current.shadow.camera.updateProjectionMatrix();
    }
  });

  return (
    <directionalLight
      ref={lightRef}
      color={color}
      intensity={intensity}
      position={position}
      castShadow={shadowsEnabled}
      shadow-mapSize-width={shadowMapSize}
      shadow-mapSize-height={shadowMapSize}
      shadow-bias={shadowBias}
      shadow-normalBias={shadowNormalBias}
      shadow-radius={pcfRadius}
      shadow-camera-near={1}
      shadow-camera-far={2000}
      shadow-camera-left={-1000}
      shadow-camera-right={1000}
      shadow-camera-top={1000}
      shadow-camera-bottom={-1000}
    />
  );
};

// ============================================================================
// SceneContent — inner Canvas content with all R3F hooks
// ============================================================================

function SceneContent({
  sceneObjects,
  onBuildingHover,
  onBuildingClick,
  onBuildingDoubleClick,
  onCanvasDoubleClick: _onCanvasDoubleClick,
  sky,
  lights,
  cameraControlsRef,
  fog,
  toneMapping,
  shadowConfig: _shadowConfig,
  sceneBackground,
  flyToTarget,
  autoRotate,
  hoveredBuildingId,
  selectedBuildingId,
  scannerActive,
  scannerParams,
  unselectedOpacity = 0.15,
}: ThreeRendererProps) {
  const lastHoveredRef = useRef<string | null>(null);
  const shadowNormalBias = useCitiesStore(s => s.shadowNormalBias);

  // ── Lights boost & hemisphere light ──────────────────────────────────────
  const ambientBoostFactor = useCitiesStore(s => s.ambientBoostFactor);
  const hemiLightSkyColor = useCitiesStore(s => s.hemiLightSkyColor);
  const hemiLightGroundColor = useCitiesStore(s => s.hemiLightGroundColor);
  const hemiLightIntensity = useCitiesStore(s => s.hemiLightIntensity);

  // Store-only event handlers (no material mutations!) ────────────────────

  // Bloom intensity follows day/night cycle: stronger at night, subtle during day
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const ssaoSamples = useCitiesStore(s => s.ssaoSamples);
  const ssaoRings = useCitiesStore(s => s.ssaoRings);
  const ssaoRadius = useCitiesStore(s => s.ssaoRadius);
  const ssaoIntensity = useCitiesStore(s => s.ssaoIntensity);
  const ssaoBias = useCitiesStore(s => s.ssaoBias);
  const ssaoLuminanceInfluence = useCitiesStore(s => s.ssaoLuminanceInfluence);
  const ssaoColor = useCitiesStore(s => s.ssaoColor);
  const bloomLuminanceThreshold = useCitiesStore(s => s.bloomLuminanceThreshold);
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomIntensityOverride = useCitiesStore(s => s.bloomIntensityOverride);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  const bloomLevels = useCitiesStore(s => s.bloomLevels);
  const bloomMipmapBlur = useCitiesStore(s => s.bloomMipmapBlur);

  // Day/night bloom modulation on top of the user's base intensity
  const bloomIntensity = useMemo(() => {
    const elev = sunElevation ?? 35;
    const nightBoost = elev < 0 ? 1.8 : elev < 15 ? 1.8 - (elev / 15) * 1.3 : 0.5;
    // Use the larger of night-boost or user override so night still looks good
    return Math.max(nightBoost, bloomIntensityOverride);
  }, [sunElevation, bloomIntensityOverride]);

  // ── Helper: extract buildingId from a raycaster intersection ────────────
  // Supports both merged mesh (vertex attribute) and per-building mesh (userData).
  const getBuildingIdFromIntersection = useCallback(
    (intersection: { object: THREE.Object3D; face?: { a: number } } | undefined): string | null => {
      if (!intersection) return null;
      const obj = intersection.object;

      // Merged building mesh: read buildingId from vertex attribute
      if (obj.userData.isMergedBuildings) {
        const face = intersection.face;
        const geometry = (obj as unknown as THREE.Mesh).geometry;
        const buildingIdAttr = geometry.getAttribute?.('buildingId');
        if (face && buildingIdAttr) {
          const numericId = buildingIdAttr.getX(face.a);
          const idMap = obj.userData.idMap as string[] | undefined;
          if (idMap && numericId >= 0 && numericId < idMap.length) {
            return idMap[numericId];
          }
        }
        return null;
      }

      // Per-building mesh: read from userData
      return (obj.userData?.buildingId as string) ?? null;
    },
    [],
  );

  const handlePointerMove = useCallback(
    (e: {
      intersections: { object: THREE.Object3D; face?: { a: number } }[];
      stopPropagation: () => void;
    }) => {
      e.stopPropagation();
      const buildingId = getBuildingIdFromIntersection(e.intersections?.[0]);
      if (buildingId !== lastHoveredRef.current) {
        lastHoveredRef.current = buildingId;
        onBuildingHover?.(buildingId);
      }
    },
    [onBuildingHover, getBuildingIdFromIntersection],
  );

  const handleClick = useCallback(
    (e: { intersections: { object: THREE.Object3D; face?: { a: number } }[]; stopPropagation: () => void }) => {
      e.stopPropagation();
      const buildingId = getBuildingIdFromIntersection(e.intersections?.[0]);
      if (buildingId) onBuildingClick?.(buildingId);
    },
    [onBuildingClick, getBuildingIdFromIntersection],
  );

  const handleDoubleClick = useCallback(
    (e: { intersections: { object: THREE.Object3D; face?: { a: number } }[]; stopPropagation: () => void }) => {
      e.stopPropagation();
      const buildingId = getBuildingIdFromIntersection(e.intersections?.[0]);
      if (buildingId) onBuildingDoubleClick?.(buildingId);
    },
    [onBuildingDoubleClick, getBuildingIdFromIntersection],
  );

  const handlePointerOut = useCallback(() => {
    lastHoveredRef.current = null;
    onBuildingHover?.(null);
  }, [onBuildingHover]);

  return (
    <>
      {/* Reactive effects */}
      <RendererSettings />
      <SceneBackground color={sceneBackground} />
      <SceneFog fog={fog} />
      <CameraController flyToTarget={flyToTarget} />
      <SceneGraphSnapshot />

      {/* Orbit controls */}
      <ControlsBridge cameraControlsRef={cameraControlsRef} autoRotate={autoRotate} />

      {/* Sky */}
      {sky && (
        <Sky
          distance={450000}
          sunPosition={[sky.sunPosition.x, sky.sunPosition.y, sky.sunPosition.z]}
          turbidity={sky.turbidity ?? 2}
          rayleigh={sky.rayleigh ?? 1}
          mieCoefficient={sky.mieCoefficient ?? 0.005}
          mieDirectionalG={sky.mieDirectionalG ?? 0.8}
        />
      )}

      {/* Ambient light */}
      {lights?.ambient && (
        <ambientLight
          color={new THREE.Color(lights.ambient.color)}
          intensity={(lights.ambient.intensity ?? 0.3) * ambientBoostFactor}
        />
      )}

      {/* Directional light — wrapped in ShadowDirLight so the shadow
          camera follows the sun as it moves across the sky */}
      {lights?.directional && (
        <ShadowDirLight
          color={new THREE.Color(lights.directional.color)}
          intensity={lights.directional.intensity ?? 1.0}
          position={[
            lights.directional.position.x,
            lights.directional.position.y,
            lights.directional.position.z,
          ]}
          shadowMapSize={_shadowConfig?.mapSize ?? 2048}
          shadowBias={_shadowConfig?.bias ?? 0.005}
          shadowNormalBias={shadowNormalBias}
          shadowsEnabled={_shadowConfig?.enabled ?? true}
          pcfRadius={_shadowConfig?.pcfRadius ?? 3}
        />
      )}

      {/* Hemisphere light — sky/ground gradient, driven by store */}
      <hemisphereLight
        color={new THREE.Color(hemiLightSkyColor)}
        groundColor={new THREE.Color(hemiLightGroundColor)}
        intensity={hemiLightIntensity}
        userData={{ isBaseLight: true, lightType: 'hemisphere' }}
      />

      {/* ── Effects group (scene graph markers for inspector) ────────────── */}
      <group name="effects">
        {/* Contact shadows — soft local shadows near the ground plane */}
        {_shadowConfig?.enabled !== false && (
          <group name="ContactShadows">
            <ContactShadows
              position={[0, 0, 0]}
              opacity={0.5}
              scale={1000}
              blur={2}
              far={50}
              resolution={512}
              userData={{
                isEffect: true,
                effectType: 'ContactShadows',
                params: { opacity: 0.5, scale: 1000, blur: 2, far: 50, resolution: 512 },
              }}
            />
          </group>
        )}
        {/* SSAO and Bloom are post-processing (not scene objects) —
            these empty groups serve as visual markers in the inspector tree */}
        <group
          name="SSAO"
          userData={{
            isEffect: true,
            effectType: 'SSAO',
            params: {
              samples: ssaoSamples,
              radius: ssaoRadius,
              intensity: ssaoIntensity,
              luminanceInfluence: ssaoLuminanceInfluence,
            },
          }}
        />
        <group
          name="Bloom"
          userData={{
            isEffect: true,
            effectType: 'Bloom',
            params: {
              luminanceThreshold: bloomLuminanceThreshold,
              luminanceSmoothing: bloomLuminanceSmoothing,
              intensity: bloomIntensityOverride,
              radius: bloomRadius,
            },
          }}
        />
      </group>

      {/* ── Scene Config group (fog, tone-mapping, shadow, sky — inspector markers) ── */}
      <group name="scene-config">
        <group
          name="fog"
          userData={{
            isConfig: true,
            configType: 'fog',
            params: {
              enabled: fog?.enabled ?? true,
              color: fog?.color ?? '#f0ece0',
              density: fog?.density ?? 0.0002,
            },
          }}
        />
        <group
          name="tone-mapping"
          userData={{
            isConfig: true,
            configType: 'tone-mapping',
            params: { exposure: toneMapping?.exposure ?? 1.2 },
          }}
        />
        <group
          name="shadow-settings"
          userData={{
            isConfig: true,
            configType: 'shadow-settings',
            params: {
              enabled: _shadowConfig?.enabled ?? true,
              mapSize: _shadowConfig?.mapSize ?? 2048,
              bias: _shadowConfig?.bias ?? 0.005,
              pcfRadius: _shadowConfig?.pcfRadius ?? 3,
            },
          }}
        />
        <group
          name="sky"
          userData={{
            isConfig: true,
            configType: 'sky',
            params: {
              turbidity: sky?.turbidity ?? 2,
              rayleigh: sky?.rayleigh ?? 1,
              mieCoefficient: sky?.mieCoefficient ?? 0.005,
              mieDirectionalG: sky?.mieDirectionalG ?? 0.8,
            },
          }}
        />
      </group>

      {/* Scene objects — all rendered via native R3F JSX (no <primitive>).
          SceneObjectAdapter recursively dispatches each object type
          (Group → MeshAdapter → LineAdapter) preserving transforms.
          Now receives reactive props for hover/selection/scanner. */}
      <EffectComposer enableNormalPass>
        <SSAO
          samples={ssaoSamples}
          rings={ssaoRings}
          radius={ssaoRadius}
          intensity={ssaoIntensity}
          bias={ssaoBias}
          luminanceInfluence={ssaoLuminanceInfluence}
          color={ssaoColor ? (ssaoColor as any) : undefined}
          worldDistanceThreshold={200}
          worldDistanceFalloff={100}
          worldProximityThreshold={20}
          worldProximityFalloff={20}
        />
        <Bloom
          luminanceThreshold={bloomLuminanceThreshold}
          luminanceSmoothing={bloomLuminanceSmoothing}
          intensity={bloomIntensity}
          radius={bloomRadius}
          levels={bloomLevels}
          mipmapBlur={bloomMipmapBlur}
        />
        {}
        <group attach={undefined as any}>
          {(sceneObjects ?? []).map(obj => (
            <SceneObjectAdapter
              key={obj.uuid}
              object={obj}
              hoveredBuildingId={hoveredBuildingId}
              selectedBuildingId={selectedBuildingId}
              scannerActive={scannerActive}
              scannerParams={scannerParams}
              unselectedOpacity={unselectedOpacity}
              onDoubleClick={handleDoubleClick}
              onClick={handleClick}
              onPointerMove={handlePointerMove}
              onPointerOut={handlePointerOut}
            />
          ))}
        </group>
      </EffectComposer>
    </>
  );
}

// ============================================================================
// Main export: ThreeRenderer
// ============================================================================

export const ThreeRenderer: FC<ThreeRendererProps> = props => {
  // Read initial renderer values from store so the first frame is consistent
  // with RendererSettings (which takes over reactively after mount).
  const initToneMappingType = useCitiesStore.getState().toneMappingType;
  const initToneMappingExposure = useCitiesStore.getState().toneMappingExposure;
  const initShadowMapType = useCitiesStore.getState().shadowMapType;

  return (
    <Canvas
      shadows="basic"
      camera={{ position: [800, 600, 800], fov: 45, near: 1, far: 1000000 }}
      gl={{
        antialias: true,
        toneMapping: initToneMappingType as THREE.ToneMapping,
        toneMappingExposure: initToneMappingExposure,
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = initShadowMapType as THREE.ShadowMapType;
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
      onPointerMissed={props.onCanvasDoubleClick}
      onDoubleClick={props.onCanvasDoubleClick}
    >
      <SceneContent {...props} />
    </Canvas>
  );
};
