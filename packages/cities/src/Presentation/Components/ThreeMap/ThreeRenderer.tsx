/**
 * ThreeRenderer — R3F + drei renderer for the Three.js city view
 *
 * Replaces the vanilla Three.js ThreeRenderer with a declarative
 * @react-three/fiber Canvas and @react-three/drei components.
 *
 * Responsibilities handled by R3F/drei:
 *   - Canvas: scene, camera, renderer, resize, toneMapping (gl prop)
 *   - OrbitControls: camera orbit (drei)
 *   - Sky: Preetham atmospheric sky (drei)
 *   - useFrame: animation loop callback
 *   - R3F events: raycaster-free pointer capture for hover/click/deselect
 *
 * All THREE.js objects (groups, meshes, line segments) are rendered via
 * native R3F JSX — no <primitive> elements. Each object type has a
 * dedicated adapter component that extracts geometry and material data
 * and renders it as proper R3F elements.
 */
import { type FC, useRef, useEffect, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeElement } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';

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
    }
  }
}

// ============================================================================
// Types
// ============================================================================

export interface ThreeRendererProps {
  sceneObjects?: THREE.Object3D[];
  /** Called every frame with delta time */
  onFrame?: (delta: number) => void;
  /** Called when a building is hovered — passes building ID or null */
  onBuildingHover?: (buildingId: string | null) => void;
  /** Called when a building is clicked — passes building ID */
  onBuildingClick?: (buildingId: string) => void;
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
  shadowConfig?: { enabled: boolean; mapSize: number; bias: number };
  /** Scene background hex color (e.g. '#1a1a2e'). Null/undefined keeps the default. */
  sceneBackground?: string | null;
  /** When set, smoothly animates camera to look at this world position */
  flyToTarget?: THREE.Vector3 | null;
  /** Enable auto-rotation of the orbit camera */
  autoRotate?: boolean;
}

// ============================================================================
// Internal components (must live inside <Canvas> to access R3F hooks)
// ============================================================================

/**
 * SceneBackground — sets scene.background reactively
 */
function SceneBackground({ color }: { color?: string | null }) {
  const { scene } = useThree();
  useEffect(() => {
    if (color) (scene.background as THREE.Color | null)?.set(color);
  }, [color, scene]);
  return null;
}

/**
 * SceneFog — sets scene.fog reactively
 */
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
 * FrameCallback — calls onFrame with delta each render frame
 */
function FrameCallback({ onFrame }: { onFrame?: (delta: number) => void }) {
  useFrame((_, delta) => onFrame?.(delta));
  return null;
}

/**
 * FlyToAnimation — smoothly moves camera to look at target
 */
function FlyToAnimation({ target }: { target?: THREE.Vector3 | null }) {
  const { camera } = useThree();

  // Access controls via R3F's internal state
  useFrame(state => {
    const controls = (state as any).controls as OrbitControlsImpl | undefined;
    if (!controls || !target) return;

    const speed = 0.04; // lerp factor per frame
    const offset = new THREE.Vector3(0, 100, -200); // look from above

    const targetPos = target.clone().add(offset);
    camera.position.lerp(targetPos, speed);

    const targetLookAt = target.clone();
    controls.target.lerp(targetLookAt, speed);
    controls.update();
  });

  return null;
}

/**
 * MeshAdapter — Converts a THREE.Mesh to native R3F JSX elements.
 *
 * Preserves the original mesh's position, rotation, and scale transforms.
 * Clones geometry for isolation so mutations (e.g. scanner) don't
 * affect the original or other references.
 *
 * Used for buildings (native events), parks, river, sea, and ground plane.
 */
const MeshAdapter: React.FC<{
  mesh: THREE.Mesh;
  onClick?: (e: { eventObject: THREE.Object3D; stopPropagation: () => void }) => void;
  onPointerMove?: (e: { eventObject: THREE.Object3D }) => void;
  onPointerOut?: () => void;
}> = ({ mesh, onClick, onPointerMove, onPointerOut }) => {
  const geometry = useMemo(() => mesh.geometry.clone(), [mesh.geometry]);

  const posAttr = geometry.getAttribute('position');
  const idxAttr = geometry.index;
  const mat = mesh.material as THREE.MeshStandardMaterial | undefined;

  return (
    <mesh
      position={mesh.position.toArray() as any}
      rotation={[mesh.rotation.x, mesh.rotation.y, mesh.rotation.z] as any}
      scale={mesh.scale.toArray() as any}
      {...({ onClick, onPointerMove, onPointerOut } as any)}
    >
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[posAttr!.array, posAttr!.itemSize]}
          count={posAttr!.count}
        />
        {idxAttr && (
          <bufferAttribute
            attach="index"
            args={[idxAttr.array, idxAttr.itemSize]}
            count={idxAttr.count}
          />
        )}
        {geometry.getAttribute('normal') && (
          <bufferAttribute
            attach="attributes-normal"
            args={[
              geometry.getAttribute('normal')!.array,
              geometry.getAttribute('normal')!.itemSize,
            ]}
            count={geometry.getAttribute('normal')!.count}
          />
        )}
        {geometry.getAttribute('uv') && (
          <bufferAttribute
            attach="attributes-uv"
            args={[geometry.getAttribute('uv')!.array, geometry.getAttribute('uv')!.itemSize]}
            count={geometry.getAttribute('uv')!.count}
          />
        )}
      </bufferGeometry>
      {mat ? (
        <meshStandardMaterial
          color={mat.color}
          opacity={mat.opacity}
          transparent={mat.transparent}
          roughness={mat.roughness}
          metalness={mat.metalness}
          emissive={mat.emissive}
          emissiveIntensity={mat.emissiveIntensity}
          side={mat.side}
          wireframe={mat.wireframe}
        />
      ) : (
        <meshStandardMaterial color={new THREE.Color(0x888899)} />
      )}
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
 * SceneObjectAdapter — Recursive dispatcher that renders any THREE.Object3D
 * as native R3F JSX based on its type.
 *
 *   - Group → recurse into children
 *   - Mesh with buildingId → MeshAdapter (with events)
 *   - Mesh without buildingId → MeshAdapter (no events)
 *   - LineSegments → LineAdapter
 */
function SceneObjectAdapter({
  object,
  onClick,
  onPointerMove,
  onPointerOut,
}: {
  object: THREE.Object3D;
  onClick?: (e: { eventObject: THREE.Object3D; stopPropagation: () => void }) => void;
  onPointerMove?: (e: { eventObject: THREE.Object3D }) => void;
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
            onClick={onClick}
            onPointerMove={onPointerMove}
            onPointerOut={onPointerOut}
          />
        ))}
      </group>
    );
  }

  // Mesh with buildingId → MeshAdapter with interaction events
  if (object instanceof THREE.Mesh && object.userData.buildingId) {
    return (
      <MeshAdapter
        mesh={object}
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerOut={onPointerOut}
      />
    );
  }

  // Mesh without buildingId (parks, river, sea, ground) → MeshAdapter without events
  if (object instanceof THREE.Mesh) {
    return <MeshAdapter mesh={object} />;
  }

  // LineSegments (roads) — keep for compatibility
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
    return (
      <directionalLight
        color={dl.color}
        intensity={dl.intensity}
        position={dl.position.toArray() as any}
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

  // Bridge ref to parent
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
      minDistance={50}
      maxDistance={3000}
      autoRotate={autoRotate}
      autoRotateSpeed={2.0}
      makeDefault
    />
  );
}

// ============================================================================
// SceneContent — inner Canvas content with all R3F hooks
// ============================================================================

function SceneContent({
  sceneObjects,
  onFrame,
  onBuildingHover,
  onBuildingClick,
  onCanvasDoubleClick: _onCanvasDoubleClick,
  sky,
  lights,
  cameraControlsRef,
  fog,
  shadowConfig: _shadowConfig,
  sceneBackground,
  flyToTarget,
  autoRotate,
}: ThreeRendererProps) {
  const lastHoveredRef = useRef<string | null>(null);

  // ── Lights boost ─────────────────────────────────────────────────────────
  const ambientBoost = 1.8; // ACES filmic tone mapping crushes low values

  // ── Building interaction events ──────────────────────────────────────────
  const hoveredMeshRef = useRef<THREE.Mesh | null>(null);

  const handlePointerMove = useCallback(
    (e: { eventObject: THREE.Object3D }) => {
      const mesh = e.eventObject as THREE.Mesh;
      const buildingId = mesh?.userData?.buildingId as string | undefined;

      // Hover highlight: restore previous, highlight current
      if (hoveredMeshRef.current && hoveredMeshRef.current !== mesh) {
        const prev = hoveredMeshRef.current;
        if (prev.material instanceof THREE.MeshStandardMaterial) {
          prev.material.emissive.setHex(0x000000);
          prev.material.emissiveIntensity = 0;
        }
      }
      if (mesh && buildingId && mesh.material instanceof THREE.MeshStandardMaterial) {
        mesh.material.emissive.setHex(0x444466);
        mesh.material.emissiveIntensity = 0.3;
        hoveredMeshRef.current = mesh;
      } else {
        hoveredMeshRef.current = null;
      }

      if (buildingId !== lastHoveredRef.current) {
        lastHoveredRef.current = buildingId ?? null;
        onBuildingHover?.(buildingId ?? null);
      }
    },
    [onBuildingHover],
  );

  const handlePointerOut = useCallback(() => {
    lastHoveredRef.current = null;
    if (hoveredMeshRef.current) {
      const mesh = hoveredMeshRef.current;
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        mesh.material.emissive.setHex(0x000000);
        mesh.material.emissiveIntensity = 0;
      }
      hoveredMeshRef.current = null;
    }
    onBuildingHover?.(null);
  }, [onBuildingHover]);

  const handleClick = useCallback(
    (e: { eventObject: THREE.Object3D; stopPropagation: () => void }) => {
      e.stopPropagation();
      const buildingId = (e.eventObject as THREE.Mesh)?.userData?.buildingId as string | undefined;
      if (buildingId) onBuildingClick?.(buildingId);
    },
    [onBuildingClick],
  );

  return (
    <>
      {/* Reactive effects */}
      <SceneBackground color={sceneBackground} />
      <SceneFog fog={fog} />
      <FrameCallback onFrame={onFrame} />
      <FlyToAnimation target={flyToTarget} />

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
          intensity={(lights.ambient.intensity ?? 0.3) * ambientBoost}
        />
      )}

      {/* Directional light */}
      {lights?.directional && (
        <directionalLight
          color={new THREE.Color(lights.directional.color)}
          intensity={lights.directional.intensity ?? 1.0}
          position={[
            lights.directional.position.x,
            lights.directional.position.y,
            lights.directional.position.z,
          ]}
          castShadow={true}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-bias={0.005}
          shadow-camera-near={1}
          shadow-camera-far={2000}
          shadow-camera-left={-1000}
          shadow-camera-right={1000}
          shadow-camera-top={1000}
          shadow-camera-bottom={-1000}
        />
      )}

      {/* Scene objects — all rendered via native R3F JSX (no <primitive>).
          SceneObjectAdapter recursively dispatches each object type
          (Group → MeshAdapter → LineAdapter) preserving transforms. */}
      {sceneObjects?.map(obj => (
        <SceneObjectAdapter
          key={obj.uuid}
          object={obj}
          onClick={handleClick}
          onPointerMove={handlePointerMove}
          onPointerOut={handlePointerOut}
        />
      ))}
    </>
  );
}

// ============================================================================
// Main export: ThreeRenderer
// ============================================================================

export const ThreeRenderer: FC<ThreeRendererProps> = props => {
  const { toneMapping } = props;

  return (
    <Canvas
      shadows
      camera={{ position: [800, 600, 800], fov: 45, near: 1, far: 1000000 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: toneMapping?.exposure ?? 1.0,
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFShadowMap;
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
      onPointerMissed={props.onCanvasDoubleClick}
    >
      <SceneContent {...props} />
    </Canvas>
  );
};
