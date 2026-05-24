/**
 * ThreeRenderer - Render loop, camera, controls, raycaster for three.js scene
 *
 * Provides a WebGL renderer with PerspectiveCamera, OrbitControls,
 * shadow mapping, raycasting, and optional Sky (Preetham atmospheric scattering).
 */
import { useEffect, useRef, type FC } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface ThreeRendererProps {
  width: number;
  height: number;
  sceneObjects?: THREE.Object3D[];
  /** Called every frame with delta time */
  onFrame?: (delta: number) => void;
  /** Called when a building is hovered — passes building ID or null */
  onBuildingHover?: (buildingId: string | null) => void;
  /** Called when a building is clicked — passes building ID */
  onBuildingClick?: (buildingId: string) => void;
  /** Called on canvas double-click — deselects current building */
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
    ambient: { color: string; intensity: number };
    directional: { color: string; intensity: number; position: THREE.Vector3 };
  };
  /** Receives the OrbitControls instance once created (for zoom buttons etc.) */
  cameraControlsRef?: React.MutableRefObject<OrbitControls | null>;
  /** Fog configuration — uses THREE.FogExp2, toggled on/off via enabled */
  fog?: { enabled: boolean; color: string; density: number; near: number; far: number } | null;
  /** Tone mapping settings — currently only exposure is applied; contrast/saturation need post-processing */
  toneMapping?: { exposure: number; contrast: number; saturation: number };
  /** Directional light shadow configuration */
  shadowConfig?: { enabled: boolean; mapSize: number; bias: number; pcfRadius: number };
  /** Scene background hex color (e.g. '#1a1a2e'). Null/undefined keeps the default. */
  sceneBackground?: string | null;
}

export const ThreeRenderer: FC<ThreeRendererProps> = ({
  width,
  height,
  sceneObjects,
  onFrame,
  onBuildingHover,
  onBuildingClick,
  onCanvasDoubleClick,
  sky,
  cameraControlsRef,
  lights,
  fog,
  toneMapping,
  shadowConfig,
  sceneBackground,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rafRef = useRef<number>(0);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const skyMeshRef = useRef<THREE.Mesh | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight | null>(null);
  // Ref to keep the latest lights prop accessible from the setup effect
  const lightsRef = useRef(lights);
  lightsRef.current = lights;

  // Keep latest onFrame in a ref so the animation loop always calls the current version
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Scene
    const scene = new THREE.Scene();
    // Set background to a dark sky color (Sky shader will override for visible area)
    scene.background = sceneBackground ? new THREE.Color(sceneBackground) : new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    // Camera
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(45, aspect, 1, 1000000);
    camera.position.set(800, 600, 800);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer with shadows
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.minDistance = 50;
    controls.maxDistance = 3000;
    controlsRef.current = controls;
    if (cameraControlsRef) cameraControlsRef.current = controls;

    // ── Dynamic lights — created once with current lights prop values ──────
    const initialLights = lightsRef.current;
    const ambient = new THREE.AmbientLight(
      initialLights?.ambient?.color ?? 0xfcf7e7,
      initialLights?.ambient?.intensity ?? 0.3,
    );
    ambient.userData._baseLight = true;
    ambientLightRef.current = ambient;
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(
      initialLights?.directional?.color ?? 0xffffff,
      initialLights?.directional?.intensity ?? 1.0,
    );
    if (initialLights?.directional?.position) {
      dirLight.position.copy(initialLights.directional.position);
    } else {
      dirLight.position.set(500, 300, -300);
    }
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 2000;
    dirLight.shadow.camera.left = -1000;
    dirLight.shadow.camera.right = 1000;
    dirLight.shadow.camera.top = 1000;
    dirLight.shadow.camera.bottom = -1000;
    dirLight.userData._baseLight = true;
    dirLightRef.current = dirLight;
    scene.add(dirLight);

    // Animation loop
    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      controls.update();
      const delta = clockRef.current.getDelta();
      onFrameRef.current?.(delta);
      renderer.render(scene, camera);
    };
    animate();

    // Mouse move handler for raycaster
    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    canvas.addEventListener('mousemove', handleMouseMove);

    // Click handler
    const handleClick = () => {
      if (!sceneRef.current || !cameraRef.current) return;
      const s = sceneRef.current;
      const cam = cameraRef.current;

      raycasterRef.current.setFromCamera(mouseRef.current, cam);
      const meshes: THREE.Mesh[] = [];
      s.traverse(child => {
        if (child instanceof THREE.Mesh && child.userData.buildingId) {
          meshes.push(child);
        }
      });

      const intersects = raycasterRef.current.intersectObjects(meshes);
      if (intersects.length > 0) {
        const hit = intersects[0].object;
        const buildingId = hit.userData.buildingId as string;
        onBuildingClick?.(buildingId);
      }
    };
    canvas.addEventListener('click', handleClick);

    // Double-click handler — deselects current building
    const handleDblClick = () => {
      onCanvasDoubleClick?.();
    };
    canvas.addEventListener('dblclick', handleDblClick);

    // Hover polling via interval (10fps is enough for UI feedback)
    let lastHovered: string | null = null;
    const hoverRafId = setInterval(() => {
      if (!sceneRef.current || !cameraRef.current) return;
      const s = sceneRef.current;
      const cam = cameraRef.current;

      raycasterRef.current.setFromCamera(mouseRef.current, cam);
      const meshes: THREE.Mesh[] = [];
      s.traverse(child => {
        if (child instanceof THREE.Mesh && child.userData.buildingId) {
          meshes.push(child);
        }
      });
      const intersects = raycasterRef.current.intersectObjects(meshes);

      let currentHovered: string | null = null;
      if (intersects.length > 0) {
        currentHovered = intersects[0].object.userData.buildingId as string;
      }

      if (currentHovered !== lastHovered) {
        lastHovered = currentHovered;
        onBuildingHover?.(currentHovered);
      }
    }, 100);

    return () => {
      cancelAnimationFrame(rafRef.current);
      clearInterval(hoverRafId);
      renderer.dispose();
      controls.dispose();
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('dblclick', handleDblClick);
      if (skyMeshRef.current) {
        skyMeshRef.current.geometry?.dispose();
        (skyMeshRef.current.material as THREE.Material)?.dispose();
        skyMeshRef.current = null;
      }
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Sky management ────────────────────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (sky) {
      // Dynamically import Sky
      import('three/examples/jsm/objects/Sky.js').then(({ Sky }) => {
        if (!sceneRef.current) return;

        // Remove existing sky if any
        if (skyMeshRef.current) {
          scene.remove(skyMeshRef.current);
          skyMeshRef.current.geometry?.dispose();
          (skyMeshRef.current.material as THREE.Material)?.dispose();
          skyMeshRef.current = null;
        }

        const skyMesh = new Sky();
        skyMesh.scale.setScalar(450000);
        skyMeshRef.current = skyMesh;
        scene.add(skyMesh);

        // Set uniforms
        const uniforms = (skyMesh.material as THREE.ShaderMaterial).uniforms;
        uniforms['turbidity'].value = sky.turbidity ?? 2;
        uniforms['rayleigh'].value = sky.rayleigh ?? 1;
        uniforms['mieCoefficient'].value = sky.mieCoefficient ?? 0.005;
        uniforms['mieDirectionalG'].value = sky.mieDirectionalG ?? 0.8;
        uniforms['sunPosition'].value.copy(sky.sunPosition);
      });
    } else {
      // Remove sky if present
      if (skyMeshRef.current) {
        scene.remove(skyMeshRef.current);
        skyMeshRef.current.geometry?.dispose();
        (skyMeshRef.current.material as THREE.Material)?.dispose();
        skyMeshRef.current = null;
      }
    }
  }, [sky ? sky.turbidity : null, sky ? sky.rayleigh : null, sky ? sky.mieCoefficient : null, sky ? sky.mieDirectionalG : null]);

  // ── Update Sky uniforms when sun position changes ──────────────────────
  useEffect(() => {
    if (!skyMeshRef.current || !sky) return;
    const uniforms = (skyMeshRef.current.material as THREE.ShaderMaterial).uniforms;
    uniforms['sunPosition'].value.copy(sky.sunPosition);
  }, [sky?.sunPosition.x, sky?.sunPosition.y, sky?.sunPosition.z]);

  // ── Fog management ──────────────────────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (fog && fog.enabled) {
      scene.fog = new THREE.FogExp2(new THREE.Color(fog.color), fog.density);
    } else {
      scene.fog = null;
    }

    return () => {
      if (sceneRef.current) {
        sceneRef.current.fog = null;
      }
    };
  }, [fog?.enabled, fog?.color, fog?.density]);

  // ── Tone mapping update ───────────────────────────────────────────────
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer || !toneMapping) return;

    renderer.toneMappingExposure = toneMapping.exposure;
    // contrast and saturation aren't directly supported by WebGLRenderer;
    // they would need a post-processing pass (e.g., EffectComposer with
    // a LUT pass or custom shader pass)
  }, [toneMapping?.exposure]);

  // ── Shadow configuration ──────────────────────────────────────────────
  useEffect(() => {
    const renderer = rendererRef.current;
    const dirLight = dirLightRef.current;
    if (!renderer || !dirLight || !shadowConfig) return;

    renderer.shadowMap.enabled = shadowConfig.enabled;
    dirLight.castShadow = shadowConfig.enabled;
    dirLight.shadow.mapSize.set(shadowConfig.mapSize, shadowConfig.mapSize);
    dirLight.shadow.bias = shadowConfig.bias;
    dirLight.shadow.camera.updateProjectionMatrix();
    // pcfRadius is not directly exposed on DirectionalLightShadow in three.js;
    // the softness of PCF shadows is controlled by renderer.shadowMap.type
    // (currently PCFSoftShadowMap). A true PCF radius control would require
    // a custom shadow material or post-processing.
  }, [shadowConfig?.enabled, shadowConfig?.mapSize, shadowConfig?.bias]);

  // ── Scene background update ───────────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (sceneBackground) {
      scene.background = new THREE.Color(sceneBackground);
    }
    // When sceneBackground is null/undefined, keep the existing background
  }, [sceneBackground]);

  // ── Dynamic lights update ──────────────────────────────────────────────
  useEffect(() => {
    if (!lights) return;
    if (ambientLightRef.current) {
      ambientLightRef.current.color.set(lights.ambient.color);
      // Bump ambient intensity for three.js (ACES filmic tone mapping crushes
      // low values). The useDayNightCycle ambientIntensity (~0.15) was tuned
      // for deck.gl's linear pipeline — three.js needs more fill light.
      ambientLightRef.current.intensity = lights.ambient.intensity * 1.8;
    }
    if (dirLightRef.current) {
      dirLightRef.current.color.set(lights.directional.color);
      dirLightRef.current.intensity = lights.directional.intensity;
      dirLightRef.current.position.copy(lights.directional.position);
    }
  }, [lights?.ambient.color, lights?.ambient.intensity, lights?.directional.color, lights?.directional.intensity, lights?.directional.position.x, lights?.directional.position.y, lights?.directional.position.z]);

  // ── Scene objects management ───────────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Remove previous scene objects (keep base lights and sky)
    const toRemove: THREE.Object3D[] = [];
    scene.children.forEach(child => {
      const isBaseLight = (child as any).userData?._baseLight === true;
      const isSky = child === skyMeshRef.current;
      if (!isBaseLight && !isSky) {
        toRemove.push(child);
      }
    });
    toRemove.forEach(child => scene.remove(child));

    // Dispose geometries and materials
    for (const obj of toRemove) {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => {
            if (typeof m !== 'string') m.dispose();
          });
        } else {
          (obj.material as THREE.Material)?.dispose();
        }
      }
    }

    // Add new objects
    if (sceneObjects) {
      sceneObjects.forEach(obj => scene.add(obj));
    }
  }, [sceneObjects]);

  // ── Resize handler ────────────────────────────────────────────────────
  useEffect(() => {
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    if (!camera || !renderer) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }, [width, height]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />;
};
