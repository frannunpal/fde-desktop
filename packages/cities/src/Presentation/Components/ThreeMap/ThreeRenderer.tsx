/**
 * ThreeRenderer — R3F + drei renderer for the Three.js city view
 *
 * Replaces the vanilla Three.js ThreeRenderer with a declarative
 * @react-three/fiber Canvas and @react-three/drei components.
 *
 * MeshAdapter is now REACTIVE — accepts hovered/selected/scannerActive as
 * props instead of mutating materials imperatively. This is the root fix
 * (FASE 0) that unblocks hover visual, scanner, and sceneNode lights.
 *
 * @eslint-disable react-hooks/refs, react-hooks/immutability
 * Three.js materials, Fog, and ShaderMaterial uniforms are inherently mutable
 * objects. The component uses useRef + lazy init (lazy init is the documented
 * R3F pattern for one-time GL object creation) and imperative uniform updates
 * inside store subscriptions / useFrame callbacks, which is the only way to
 * drive Three.js uniforms at 60fps without re-rendering React.
 */
/* eslint-disable react-hooks/refs */
import { type FC, useRef, useEffect, useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeElement } from '@react-three/fiber';
import { OrbitControls, Sky, Stats } from '@react-three/drei';
import {
  EffectComposer,
  SSAO,
  Bloom,
  BrightnessContrast,
  HueSaturation,
} from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBuildingScannerMaterial } from '../../Effects/buildingScannerMaterial';
import {
  createMergedBuildingMaterial,
  updateMergedSelection,
  setMergedScannerParams,
  setMergedOpacity,
} from '../../Effects/mergedBuildingMaterial';
import { createRoadMaterial } from '../../Effects/roadMarkingsMaterial';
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
      mesh: ThreeElement<typeof THREE.Mesh> & { customDepthMaterial?: THREE.Material };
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
  /** Fog configuration — THREE.Fog (linear) for near/far control; density scales the near/far window */
  fog?: { enabled: boolean; color: string; density: number; near: number; far: number } | null;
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

  // ── Stats / FPS panel ──────────────────────────────────────────────────
  /** Ref to the container div where the drei Stats widget mounts */
  statsContainerRef?: React.RefObject<HTMLDivElement | null>;
  /** Whether the Stats widget is visible */
  statsOpen?: boolean;
}

// ============================================================================
// Internal components (must live inside <Canvas> to access R3F hooks)
// ============================================================================

/**
 * ContextLostHandler — Handles WebGL context loss/restore
 *
 * When the WebGL context is lost (GPU timeout, memory pressure, compositor
 * interference), Three.js + R3F can recover if we:
 * 1. Prevent default browser behavior (allows Three.js to restore)
 * 2. Invalidate on restoration (forces a re-render with frameloop="demand")
 */
function ContextLostHandler() {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    if (!canvas) return;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      console.warn('[ThreeRenderer] WebGL context lost — attempting restore...');
    };

    const handleContextRestored = () => {
      console.log('[ThreeRenderer] WebGL context restored — invalidating');
      invalidate();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, [gl, invalidate]);

  return null;
}

/**
 * StoreInvalidator — calls invalidate() whenever ANY store field changes.
 * Required because frameloop="demand" won't re-render on its own.
 *
 * Single subscription with no selector → fires once per Zustand setState
 * (multi-field setState is one notification). R3F coalesces multiple
 * invalidate() calls in the same microtask into one frame, so this is cheaper
 * than per-field selectors + a 22-dep useEffect (which would also re-render
 * this component on every change).
 */
function StoreInvalidator() {
  const { invalidate } = useThree();
  useEffect(() => useCitiesStore.subscribe(() => invalidate()), [invalidate]);
  return null;
}

// SceneBackground — `.set(color)` mutates the existing scene.background Color
// in place when one exists; otherwise it leaves scene.background as-is.
// (R3F installs a default Color background; we don't replace the instance.)
function SceneBackground({ color }: { color?: string | null }) {
  const { scene, invalidate } = useThree();
  useEffect(() => {
    if (color) (scene.background as THREE.Color | null)?.set(color);
    invalidate();
  }, [color, scene, invalidate]);
  return null;
}

/** Reactively applies renderer-level settings from the store (tone mapping, shadow map type). */
function RendererSettings() {
  const { gl } = useThree();
  // Store gl in a ref so the React Compiler doesn't flag mutations
  const glRef = useRef(gl);
  glRef.current = gl;
  const toneMappingType = useCitiesStore(s => s.toneMappingType);
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const shadowMapType = useCitiesStore(s => s.shadowMapType);
  useEffect(() => {
    glRef.current.toneMapping = toneMappingType as THREE.ToneMapping;
    glRef.current.toneMappingExposure = toneMappingExposure;
  }, [toneMappingType, toneMappingExposure]);
  useEffect(() => {
    glRef.current.shadowMap.enabled = true;
    glRef.current.shadowMap.type = shadowMapType as THREE.ShadowMapType;
    glRef.current.shadowMap.needsUpdate = true;
  }, [shadowMapType]);
  return null;
}

// SceneFog — mounts a single THREE.Fog and mutates its color/near/far in place
// on every store change. The Fog instance is reused (no allocation per frame
// during the day/night transition), and the Color object inside the Fog is
// also reused (just .set() with the new hex).
function SceneFog({ fog: _fogProp }: { fog?: ThreeRendererProps['fog'] }) {
  const { scene, invalidate } = useThree();
  // Store scene in a ref for mutation
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  // useRef for the fog instance — the React Compiler won't flag mutations
  // on refs. We mutate .color, .near, .far imperatively from the store
  // subscription, avoiding re-renders during day/night transitions.
  const fogRef = useRef<THREE.Fog | null>(null);
  if (!fogRef.current) {
    fogRef.current = new THREE.Fog(new THREE.Color('#000000'), 1, 1000);
  }
  const fogInst = fogRef.current;

  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      const enabled = s.fogEnabled ?? true;
      if (enabled) {
        const densityScale = 1 - Math.min(0.98, (s.fogDensity ?? 0) * 50);
        const near = Math.max(1, (s.fogNear ?? 50) * densityScale);
        const far = Math.max(near + 1, (s.fogFar ?? 800) * densityScale);
        fogInst.color.set(s.fogColor ?? '#f0ece0');
        fogInst.near = near;
        fogInst.far = far;
        const currScene = sceneRef.current;
        if (currScene.fog !== (fogInst as unknown as typeof currScene.fog)) {
          currScene.fog = fogInst as unknown as typeof currScene.fog;
        }
      } else if (sceneRef.current.fog) {
        sceneRef.current.fog = null;
      }
      invalidate();
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, [invalidate, fogInst]);

  return null;
}

/**
 * CameraController — Calls useCameraControl hook (must be inside <Canvas>).
 * Handles fly-to, orbit, cooldown, and user interruption.
 * Also bridges Theatre camera sliders (camPitch, camBearing, camZoom) to OrbitControls.
 */
function CameraController({ flyToTarget }: { flyToTarget?: THREE.Vector3 | null }) {
  useCameraControl(flyToTarget ?? null, {
    cooldownMs: 4000,
    enableOrbitAfterFlyto: false,
  });

  // ── Theatre camera sliders → OrbitControls ──────────────────────────────
  const { camera, invalidate } = useThree();
  const controls = useThree(s => (s as any).controls) as
    | import('three/examples/jsm/controls/OrbitControls.js').OrbitControls
    | null;
  const camPitch = useCitiesStore(s => s.camPitch);
  const camBearing = useCitiesStore(s => s.camBearing);
  const camZoom = useCitiesStore(s => s.camZoom);

  useEffect(() => {
    if (!controls) return;
    // Convert pitch (0-85°) to polar angle (0 = top, PI = bottom) → we want 85° pitch = near-horizon
    const polarAngle = THREE.MathUtils.degToRad(90 - camPitch);
    // Bearing as azimuth
    const azimuth = THREE.MathUtils.degToRad(camBearing);
    // Zoom level 0-22 → exponential distance: level 22 = close, level 0 = far
    const distance = 5000 * Math.pow(0.5, camZoom / 3);

    // Position camera at computed spherical coords around current target
    const target = controls.target;
    camera.position.set(
      target.x + distance * Math.sin(polarAngle) * Math.sin(azimuth),
      target.y + distance * Math.cos(polarAngle),
      target.z + distance * Math.sin(polarAngle) * Math.cos(azimuth),
    );
    controls.update();
    invalidate();
  }, [camPitch, camBearing, camZoom, controls, camera, invalidate]);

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
  // useRef for the scanner material — mutated imperatively in effects,
  // so the React Compiler must not flag it.
  const scannerMatRef = useRef<ReturnType<typeof createBuildingScannerMaterial> | null>(null);
  if (!scannerMatRef.current) {
    scannerMatRef.current = createBuildingScannerMaterial();
    const mat = scannerMatRef.current;
    mat.uniforms.uEnabled.value = 1;
    mat.uniforms.uScanColor.value = new THREE.Color(scannerParams.scanColor);
    mat.uniforms.uScanSpeed.value = scannerParams.scanSpeed;
    mat.uniforms.uDotColor.value = new THREE.Color(scannerParams.dotColor);
    mat.uniforms.uDotDensity.value = scannerParams.dotDensity;
    mat.uniforms.uDotOpacity.value = scannerParams.dotOpacity;
    mat.uniforms.uBuildingHeight.value = buildingHeight;
    mat.uniforms.uScanRangeMax.value =
      scannerParams.cityMaxHeight && scannerParams.cityMaxHeight > 0
        ? scannerParams.cityMaxHeight
        : buildingHeight * 1.1;
  }
  const scannerMat = scannerMatRef.current;
  useFrame(({ invalidate }, delta) => {
    if (scannerMat.uniforms.uTime) {
      scannerMat.uniforms.uTime.value += delta;
      invalidate();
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
  // Create the merged ShaderMaterial once — useRef avoids React Compiler
  // warnings about mutating the material imperatively in effects.
  const mergedMatRef = useRef<ReturnType<typeof createMergedBuildingMaterial> | null>(null);
  if (!mergedMatRef.current) mergedMatRef.current = createMergedBuildingMaterial();
  const mergedMat = mergedMatRef.current;

  // ShaderMaterial with transparent:true is excluded from Three.js shadow render pass.
  // Passing MeshDepthMaterial as customDepthMaterial prop forces shadow projection to work
  // regardless of the main material's transparency setting.
  const depthMatRef = useRef<THREE.MeshDepthMaterial | null>(null);
  if (!depthMatRef.current) {
    depthMatRef.current = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      side: THREE.DoubleSide,
    });
  }
  const depthMat = depthMatRef.current;

  // ── Reactive uniforms: selection / hover (React props, not store) ──────
  useEffect(() => {
    updateMergedSelection(
      mergedMat,
      selectedBuildingId ?? null,
      hoveredBuildingId ?? null,
      idMap,
      unselectedOpacity,
    );
  }, [mergedMat, selectedBuildingId, hoveredBuildingId, idMap, unselectedOpacity]);

  // ── Imperative uniform sync from store (Paso 5) ───────────────────────────
  // All animated/store-driven uniforms (sun, ambient, tint, windows, fog) are
  // applied via a single useCitiesStore.subscribe() that reads getState() on
  // every notification. This avoids ~12 selectors + 4 useEffects that would
  // each re-render MergedBuildingMesh ~60×/s during the day/night cycle.
  useEffect(() => {
    const u =
      mergedMat.uniforms as unknown as import('../../../Presentation/Effects/mergedBuildingMaterial').MergedBuildingUniforms;
    const apply = () => {
      const s = useCitiesStore.getState();
      // Sun direction + color + ambient
      const [sx, sy, sz] = SunCalculationService.getSunDirection(
        s.sunAngle ?? 180,
        s.sunElevation ?? 50,
      );
      u.uSunDir.value.set(sx, sy, sz);
      if (s.sunColor) u.uSunColor.value.set(s.sunColor);
      u.uAmbientStrength.value = s.ambientIntensity ?? 0.3;
      setMergedOpacity(mergedMat, s.buildingsOpacity ?? 1);
      // Tint / shininess / wireframe
      if (u.uTintColor) {
        u.uTintColor.value.set(s.buildingTint ?? '#ffffff');
        u.uShininess.value = s.buildingShininess ?? 0;
        mergedMat.wireframe = s.buildingWireframe ?? false;
      }
      if (u.uWireframeColor) {
        u.uWireframeColor.value.set(s.wireframeColor ?? '#4a4a55');
        u.uWireframeEnabled.value = s.buildingWireframe ? 1 : 0;
      }
      // Window shader params
      if (u.uWindowEmissiveIntensity) {
        u.uWindowEmissiveIntensity.value = s.windowEmissiveIntensity ?? 0;
        u.uWindowLitFraction.value = s.windowLitFraction ?? 0.5;
        u.uWindowReflectionIntensity.value = s.windowReflectionIntensity ?? 0;
        u.uWindowGridScale.value = s.windowGridScale ?? 0.5;
        u.uWindowEmissiveColor.value.set(s.windowEmissiveColor ?? '#ffcc88');
        u.uFloorHeight.value = s.floorHeight ?? 3.5;
        u.uNormalStrength.value = s.normalStrength ?? 0.2;
        u.uCementRelief.value = s.cementRelief ?? 0.15;
        u.uAoCavityStrength.value = s.aoCavityStrength ?? 0.2;
      }
      // Fog
      if (u.fogColor) {
        u.fogColor.value.set(s.fogColor ?? '#f0ece0');
        u.fogNear.value = s.fogNear ?? 50;
        u.fogFar.value = s.fogFar ?? 800;
      }
    };
    apply();
    // Single subscription with no selector → 1 callback per setState notification.
    // StoreInvalidator handles invalidate() globally so we don't double-fire here.
    return useCitiesStore.subscribe(apply);
  }, [mergedMat]);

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

  // ── Per-frame uniforms ─────────────────────────────────────────────────
  // Scanner time: when scannerActive we drive the loop with invalidate() so
  // the sweep keeps animating (frameloop="demand" otherwise stops).
  // Camera position: we only copy it into the envMap uniform when the camera
  // actually moved (OrbitControls already invalidates on user input, so we
  // don't need to invalidate here for that case).
  //
  // The material is read through a ref inside the frame callback so the
  // React Compiler doesn't flag uniform mutation as "modifying a hook-bound
  // value after render" — refs are the documented escape hatch for mutable
  // state owned outside the render cycle.
  const matRef = useRef<typeof mergedMat | null>(null);
  useEffect(() => {
    matRef.current = mergedMat;
  }, [mergedMat]);

  const timeRef = useRef(0);
  // Cached previous camera coords as three primitives — avoids allocating a
  // new array each frame the camera moves.
  const prevCamXRef = useRef<number>(NaN);
  const prevCamYRef = useRef<number>(NaN);
  const prevCamZRef = useRef<number>(NaN);
  useFrame(({ camera, invalidate: invalidateFrame }, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const u =
      mat.uniforms as unknown as import('../../../Presentation/Effects/mergedBuildingMaterial').MergedBuildingUniforms;

    if (scannerActive) {
      timeRef.current += delta;
      u.uTime.value = timeRef.current;
      invalidateFrame();
    }

    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;
    if (cx !== prevCamXRef.current || cy !== prevCamYRef.current || cz !== prevCamZRef.current) {
      u.uCameraPosition.value.set(cx, cy, cz);
      prevCamXRef.current = cx;
      prevCamYRef.current = cy;
      prevCamZRef.current = cz;
    }
  });

  return (
    <mesh
      geometry={geometry}
      {...({ onClick, onDoubleClick, onPointerMove, onPointerOut } as any)}
      userData={{ isMergedBuildings: true, idMap }}
      castShadow
      receiveShadow
      customDepthMaterial={depthMat}
    >
      <primitive object={mergedMat} attach="material" />
    </mesh>
  );
};

/**
 * RoadMesh — Renders a road segment mesh with the procedural road markings
 * ShaderMaterial instead of the default MeshBasicMaterial.
 */
const RoadMesh: React.FC<{ mesh: THREE.Mesh; colorOverride?: string }> = ({
  mesh,
  colorOverride,
}) => {
  const geometry = useMemo(() => mesh.geometry.clone(), [mesh.geometry]);
  const roadMat = useMemo(() => createRoadMaterial(), []);

  // Apply colour override from store
  useEffect(() => {
    if (colorOverride) {
      (roadMat.uniforms.uRoadColor.value as THREE.Color).set(colorOverride);
    }
  }, [roadMat, colorOverride]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <primitive object={roadMat} attach="material" />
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
  colorOverride?: string;
  opacityOverride?: number;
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
  colorOverride,
  opacityOverride,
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

  // Memoize effective color to avoid THREE.Color allocation per render
  const effectiveColor = useMemo(() => {
    if (colorOverride) return new THREE.Color(colorOverride);
    return origMat.color;
  }, [colorOverride, origMat.color]);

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
        color={effectiveColor}
        opacity={opacityOverride ?? effectiveOpacity}
        transparent={(opacityOverride ?? effectiveOpacity) < 1 || origMat.transparent}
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
    return Number((node?.values?.mapSize as string) ?? '1024');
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
      shadow-camera-left={-400}
      shadow-camera-right={400}
      shadow-camera-top={400}
      shadow-camera-bottom={-400}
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
  colorOverride,
  opacityOverride,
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
  colorOverride?: string;
  opacityOverride?: number;
}) {
  // For non-building meshes (roads, parks, river, sea), read store values
  const roadColor = useCitiesStore(s => s.roadColor);
  const roadsOpacity = useCitiesStore(s => s.roadsOpacity);
  const parkColor = useCitiesStore(s => s.parkColor);
  const parksOpacity = useCitiesStore(s => s.parksOpacity);
  const riverColor = useCitiesStore(s => s.riverColor);
  const riverOpacity = useCitiesStore(s => s.riverOpacity);
  const seaColor = useCitiesStore(s => s.seaColor);
  const seaOpacity = useCitiesStore(s => s.seaOpacity);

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
    const mt = object.userData.meshType as string | undefined;

    // Roads → use procedural road markings material
    if (mt === 'road') {
      return <RoadMesh mesh={object} colorOverride={roadColor} />;
    }

    const cOverride =
      mt === 'road'
        ? roadColor
        : mt === 'park'
          ? parkColor
          : mt === 'river'
            ? riverColor
            : mt === 'sea'
              ? seaColor
              : colorOverride;
    const oOverride =
      mt === 'road'
        ? roadsOpacity
        : mt === 'park'
          ? parksOpacity
          : mt === 'river'
            ? riverOpacity
            : mt === 'sea'
              ? seaOpacity
              : opacityOverride;
    return (
      <MeshAdapter
        mesh={object}
        hovered={false}
        selected={null}
        scannerActive={false}
        unselectedOpacity={1}
        colorOverride={cOverride}
        opacityOverride={oOverride}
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
      <hemisphereLight color={hl.color} groundColor={hl.groundColor} intensity={hl.intensity} />
    );
  }

  return null;
}

/**
 * SceneVisibilityToggles — reads buildingsEnabled/roadsEnabled/etc from store
 * and toggles child.visible on the sceneGroup's named children.
 */
function SceneVisibilityToggles() {
  const { scene } = useThree();
  const buildingsEnabled = useCitiesStore(s => s.buildingsEnabled);
  const roadsEnabled = useCitiesStore(s => s.roadsEnabled);
  const parksEnabled = useCitiesStore(s => s.parksEnabled);
  const riverEnabled = useCitiesStore(s => s.riverEnabled);
  const seaEnabled = useCitiesStore(s => s.seaEnabled);

  useEffect(() => {
    const toggle = (name: string, on: boolean) => {
      const obj = scene.getObjectByName(name);
      if (obj) obj.visible = on;
    };
    toggle('Buildings', buildingsEnabled ?? true);
    // Roads (Roads_Main, Roads_Major, Roads_Minor, Roads_Coast) — find by prefix
    scene.traverse(child => {
      if (child.name.startsWith('Roads_')) child.visible = roadsEnabled ?? true;
      if (child.name.startsWith('Park_')) child.visible = parksEnabled ?? true;
    });
    toggle('River', riverEnabled ?? true);
    toggle('Sea', seaEnabled ?? true);
  }, [buildingsEnabled, roadsEnabled, parksEnabled, riverEnabled, seaEnabled, scene]);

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
// Reactive lights — wrappers that mount the THREE.Light once and mutate
// .color / .intensity in-place via useCitiesStore.subscribe. This avoids
// allocating new THREE.Color objects (~3/render of SceneContent → 180/s during
// day/night transition) and keeps SceneContent from re-rendering on light
// changes.
// ============================================================================

const ReactiveAmbientLight: React.FC = () => {
  const ref = useRef<THREE.AmbientLight>(null!);
  // Also subscribe to ambientLightEnabled toggling; when disabled,
  // we could remove the light, but simpler: just hide the stored instance.
  const [enabled, setEnabled] = useState(
    () => useCitiesStore.getState().ambientLightEnabled ?? true,
  );
  useEffect(() => {
    return useCitiesStore.subscribe(() => {
      setEnabled(useCitiesStore.getState().ambientLightEnabled ?? true);
    });
  }, []);
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      if (!ref.current) return;
      ref.current.color.set(s.ambientColor ?? '#99bbdd');
      ref.current.intensity = (s.ambientIntensity ?? 0.3) * (s.ambientBoostFactor ?? 1);
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);
  if (!enabled) return null;
  return <ambientLight ref={ref} />;
};

const ReactiveHemisphereLight: React.FC = () => {
  const ref = useRef<THREE.HemisphereLight>(null!);
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      if (!ref.current) return;
      ref.current.color.set(s.hemiLightSkyColor ?? '#88ccff');
      ref.current.groundColor.set(s.hemiLightGroundColor ?? '#332211');
      ref.current.intensity = s.hemiLightIntensity ?? 0.3;
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);
  return <hemisphereLight ref={ref} userData={{ isBaseLight: true, lightType: 'hemisphere' }} />;
};

// SsaoBloomPasses — isolates the SSAO + Bloom selectors into a single
// sub-component inside <EffectComposer>. Because SceneContent no longer reads
// these store fields, only this small leaf re-renders when bloom/ssao params
// change (e.g. during the day/night transition that animates
// bloomIntensity/Radius/Threshold).
// EffectInspectorMarkers — empty <group> nodes that mirror current SSAO/Bloom
// params for the SceneOutliner. Isolated here so the param-reading selectors
// don't force SceneContent to re-render on every day/night tick.
const EffectInspectorMarkers: React.FC = () => {
  const ssaoSamples = useCitiesStore(s => s.ssaoSamples);
  const ssaoRadius = useCitiesStore(s => s.ssaoRadius);
  const ssaoIntensity = useCitiesStore(s => s.ssaoIntensity);
  const ssaoLuminanceInfluence = useCitiesStore(s => s.ssaoLuminanceInfluence);
  const bloomLuminanceThreshold = useCitiesStore(s => s.bloomLuminanceThreshold);
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomIntensityOverride = useCitiesStore(s => s.bloomIntensityOverride);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  return (
    <>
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
    </>
  );
};

const SsaoBloomPasses: React.FC = () => {
  const ssaoSamples = useCitiesStore(s => s.ssaoSamples);
  const ssaoRings = useCitiesStore(s => s.ssaoRings);
  const ssaoRadius = useCitiesStore(s => s.ssaoRadius);
  const ssaoIntensity = useCitiesStore(s => s.ssaoIntensity);
  const ssaoBias = useCitiesStore(s => s.ssaoBias);
  const ssaoLuminanceInfluence = useCitiesStore(s => s.ssaoLuminanceInfluence);
  const ssaoColorStr = useCitiesStore(s => s.ssaoColor);
  const bloomLuminanceThreshold = useCitiesStore(s => s.bloomLuminanceThreshold);
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomIntensity = useCitiesStore(s => s.bloomIntensityOverride);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  const bloomLevels = useCitiesStore(s => s.bloomLevels);
  const bloomMipmapBlur = useCitiesStore(s => s.bloomMipmapBlur);
  const toneMappingContrast = useCitiesStore(s => s.toneMappingContrast);
  const toneMappingSaturation = useCitiesStore(s => s.toneMappingSaturation);
  // Memoize the Color so we only allocate when the hex string actually changes.
  // SSAO expects a THREE.Color via its prop; we cast through unknown because
  // duplicate @types/three resolutions (this package vs workspace root) don't
  // structurally match even though the runtime is identical.
  const ssaoColor = useMemo(
    () => (ssaoColorStr ? new THREE.Color(ssaoColorStr) : undefined),
    [ssaoColorStr],
  );
  type SsaoColorProp = Parameters<typeof SSAO>[0]['color'];
  return (
    <>
      <SSAO
        samples={ssaoSamples}
        rings={ssaoRings}
        radius={ssaoRadius}
        intensity={ssaoIntensity}
        bias={ssaoBias}
        luminanceInfluence={ssaoLuminanceInfluence}
        color={ssaoColor as unknown as SsaoColorProp}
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
      {/* BrightnessContrast: contrast 0-2 remapped to -1..1 (1.0=no change → 0) */}
      <BrightnessContrast brightness={0} contrast={toneMappingContrast - 1} />
      {/* HueSaturation: saturation 0-2 remapped to -1..1 (1.0=no change → 0) */}
      <HueSaturation saturation={toneMappingSaturation - 1} hue={0} />
    </>
  );
};

// Drei <Sky> with sunPosition driven from the store imperatively. The initial
// tuple is read from the store on mount; subsequent changes are written
// directly to the underlying ShaderMaterial uniform (Vector3 mutated in place,
// no allocations) so React doesn't re-render this component.
const SKY_SUN_DISTANCE = 500;

function computeSunXYZ(sunAngleDeg: number, sunElevationDeg: number): [number, number, number] {
  const altRad = sunElevationDeg * (Math.PI / 180);
  const azRad = sunAngleDeg * (Math.PI / 180);
  return [
    SKY_SUN_DISTANCE * Math.cos(altRad) * Math.sin(azRad),
    SKY_SUN_DISTANCE * Math.sin(altRad),
    SKY_SUN_DISTANCE * Math.cos(altRad) * Math.cos(azRad),
  ];
}

const ReactiveSky: React.FC<{
  turbidity?: number;
  rayleigh?: number;
  mieCoefficient?: number;
  mieDirectionalG?: number;
}> = ({ turbidity = 2, rayleigh = 1, mieCoefficient = 0.005, mieDirectionalG = 0.8 }) => {
  const groupRef = useRef<THREE.Group>(null!);
  const initialSunPosition = useMemo<[number, number, number]>(() => {
    const s = useCitiesStore.getState();
    return computeSunXYZ(s.sunAngle ?? 135, s.sunElevation ?? 35);
  }, []);

  // After mount, subscribe to sunAngle/sunElevation and mutate the sky shader's
  // sunPosition uniform in place. The Sky from drei mounts a Mesh+ShaderMaterial
  // as the only child of our wrapper group, so we can reach it via groupRef.
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      const [x, y, z] = computeSunXYZ(s.sunAngle ?? 135, s.sunElevation ?? 35);
      const skyMesh = groupRef.current?.children[0] as THREE.Mesh | undefined;
      const mat = skyMesh?.material as THREE.ShaderMaterial | undefined;
      const u = mat?.uniforms?.sunPosition as { value: THREE.Vector3 } | undefined;
      if (u) u.value.set(x, y, z);
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);

  return (
    <group ref={groupRef}>
      <Sky
        distance={450000}
        sunPosition={initialSunPosition}
        turbidity={turbidity}
        rayleigh={rayleigh}
        mieCoefficient={mieCoefficient}
        mieDirectionalG={mieDirectionalG}
      />
    </group>
  );
};

// ============================================================================
// ShadowDirLight — Directional light with useFrame to keep the shadow camera
// synced to the sun position as the day/night cycle progresses.
// Without this, Three.js won't update the shadow camera's world matrix
// reactively and shadows would appear frozen.
// ============================================================================
// Animated props (color/intensity/position) come from the store imperatively;
// only the structural shadow settings (mapSize/bias/etc) stay as React props.
const ShadowDirLight: React.FC<{
  shadowMapSize?: number;
  shadowBias?: number;
  shadowNormalBias?: number;
  shadowsEnabled?: boolean;
  pcfRadius?: number;
}> = ({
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

  // Sync animated color/intensity/position from the store imperatively.
  // The shadow camera matrix is updated whenever position changes (below in useFrame).
  useEffect(() => {
    const SUN_DIST = 500;
    const apply = () => {
      const s = useCitiesStore.getState();
      const l = lightRef.current;
      if (!l) return;
      if (s.sunColor) l.color.set(s.sunColor);
      const isNight = (s.sunElevation ?? 35) < 0;
      l.intensity = isNight ? 0 : (s.directionalIntensity ?? 0.8);
      const altRad = (s.sunElevation ?? 35) * (Math.PI / 180);
      const azRad = (s.sunAngle ?? 135) * (Math.PI / 180);
      l.position.set(
        SUN_DIST * Math.cos(altRad) * Math.sin(azRad),
        SUN_DIST * Math.sin(altRad),
        SUN_DIST * Math.cos(altRad) * Math.cos(azRad),
      );
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);

  // Update shadow camera matrix only when position actually changes.
  const prevPos = useRef<[number, number, number]>([NaN, NaN, NaN]);
  useFrame(({ invalidate }) => {
    if (!lightRef.current) return;
    const [px, py, pz] = prevPos.current;
    const { x, y, z } = lightRef.current.position;
    if (x !== px || y !== py || z !== pz) {
      prevPos.current = [x, y, z];
      lightRef.current.target.updateMatrixWorld();
      lightRef.current.shadow.camera.updateProjectionMatrix();
      invalidate();
    }
  });

  return (
    <directionalLight
      ref={lightRef}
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
  statsContainerRef,
  statsOpen,
}: ThreeRendererProps) {
  const lastHoveredRef = useRef<string | null>(null);
  const shadowNormalBias = useCitiesStore(s => s.shadowNormalBias);
  const sceneNodes = useCitiesStore(s => s.sceneNodes);

  // Ambient & hemisphere light values are read from the store imperatively
  // inside ReactiveAmbientLight / ReactiveHemisphereLight wrappers.

  // SSAO + Bloom selectors live inside <SsaoBloomPasses /> so SceneContent
  // doesn't re-render when the day/night cycle animates bloom/ssao params.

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
    (e: {
      intersections: { object: THREE.Object3D; face?: { a: number } }[];
      stopPropagation: () => void;
    }) => {
      e.stopPropagation();
      const buildingId = getBuildingIdFromIntersection(e.intersections?.[0]);
      if (buildingId) onBuildingClick?.(buildingId);
    },
    [onBuildingClick, getBuildingIdFromIntersection],
  );

  const handleDoubleClick = useCallback(
    (e: {
      intersections: { object: THREE.Object3D; face?: { a: number } }[];
      stopPropagation: () => void;
    }) => {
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
      <StoreInvalidator />
      <RendererSettings />
      <SceneVisibilityToggles />
      <SceneBackground color={sceneBackground} />
      <SceneFog fog={fog} />
      <CameraController flyToTarget={flyToTarget} />
      {/* Three.js Stats panel (FPS / MS / MEM) — mounted inside the Popover */}
      {statsOpen && statsContainerRef && (
        <Stats
          parent={statsContainerRef as React.RefObject<HTMLElement>}
          showPanel={0}
          className="three-stats-override"
        />
      )}
      <SceneGraphSnapshot />

      {/* Orbit controls */}
      <ControlsBridge cameraControlsRef={cameraControlsRef} autoRotate={autoRotate} />

      {/* Sky — sunPosition is mutated from the store imperatively inside
          ReactiveSky; the shader-param props only change when the user edits
          turbidity/rayleigh/mie sliders (rare), so SceneContent doesn't
          re-render on each rAF tick of the day/night cycle. */}
      {sky && (
        <ReactiveSky
          turbidity={sky.turbidity ?? 2}
          rayleigh={sky.rayleigh ?? 1}
          mieCoefficient={sky.mieCoefficient ?? 0.005}
          mieDirectionalG={sky.mieDirectionalG ?? 0.8}
        />
      )}

      {/* Ambient light — reactive wrapper reads color/intensity from store */}
      {lights?.ambient && <ReactiveAmbientLight />}

      {/* Directional light — wrapped in ShadowDirLight so the shadow camera
          follows the sun. Color/intensity/position come from the store
          imperatively, so the only React props are the structural shadow settings. */}
      {lights?.directional && (
        <ShadowDirLight
          shadowMapSize={_shadowConfig?.mapSize ?? 2048}
          shadowBias={_shadowConfig?.bias ?? 0.005}
          shadowNormalBias={shadowNormalBias}
          shadowsEnabled={_shadowConfig?.enabled ?? true}
          pcfRadius={_shadowConfig?.pcfRadius ?? 3}
        />
      )}

      {/* Hemisphere light — sky/ground colors and intensity from store.
          Only mounted when no hemisphere-light sceneNode exists, to avoid
          duplicating the light (buildThreeJsNonGeoObjects creates one from
          the scene graph when a hemisphere-light node is added via Theatre). */}
      {!sceneNodes.some(n => n.schemaType === 'hemisphere-light') && <ReactiveHemisphereLight />}

      {/* ── Effects group (scene graph markers for inspector) ──────────────
          SSAO/Bloom params are read inside EffectInspectorMarkers so the
          live values only re-render those two empty <group> nodes, not
          all of SceneContent. */}
      <group name="effects">
        <EffectInspectorMarkers />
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
              near: fog?.near ?? 50,
              far: fog?.far ?? 800,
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
        {/* SSAO + Bloom selectors are isolated in their own component so the
            day/night animation only re-renders this leaf, not all of SceneContent. */}
        <SsaoBloomPasses />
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
      frameloop="always"
      shadows="basic"
      camera={{ position: [800, 600, 800], fov: 45, near: 1, far: 1000000 }}
      gl={{
        antialias: true,
        toneMapping: initToneMappingType as THREE.ToneMapping,
        toneMappingExposure: initToneMappingExposure,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = initShadowMapType as THREE.ShadowMapType;
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
      onPointerMissed={props.onCanvasDoubleClick}
      onDoubleClick={props.onCanvasDoubleClick}
    >
      <ContextLostHandler />
      <SceneContent {...props} />
    </Canvas>
  );
};
