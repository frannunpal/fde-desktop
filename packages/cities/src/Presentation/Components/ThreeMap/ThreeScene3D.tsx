/**
 * ThreeScene3D - Smart wrapper that renders cities with three.js
 *
 * Flow:
 *   generation 'done' → convertToThreeScene(data) → render
 *   → background: exportSceneToGLTF → IndexedDB cache
 *
 * Features: Sky (Preetham atmospheric scattering), shadows, raycaster, ground plane, UI.
 *
 * ── Hook ordering constraint ──────────────────────────────────────────────────
 * React assigns state to hooks by call position.  The ORIGINAL hook order (before
 * any new features were added) is frozen at the top of this component.  All new
 * hooks are appended AFTER the original ones so that existing state slots are
 * never shifted.  See the two labeled sections below.
 * ──────────────────────────────────────────────────────────────────────────────
 */
import { type FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { convertToThreeScene } from '../../SceneGraph/convertToThreeScene';
import { exportSceneToGLTF, loadGLTFFromBuffer } from '../../SceneGraph/gltfUtils';
import { IndexedDBCityCache } from '../../../Infrastructure/Adapters/IndexedDBCityCache';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import type { Building } from '../../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../../Application/Ports/IMapGenerator';
import { ThreeMap } from './ThreeMap';
import MapOverlay from '../DeckGLMap/MapOverlay';
import { CssEffectsOverlay } from '../DeckGLMap/CssEffectsOverlay';
import { BuildingFilterOverlay } from './BuildingFilterOverlay';
import { BuildingTooltipOverlay } from './BuildingTooltipOverlay';
import { createBuildingScannerMaterial, updateScannerTime } from '../../Effects/buildingScannerMaterial';

export interface ThreeScene3DProps {
  onTheatreToggle?: () => void;
}

// Reference coordinates for sun position calculation
const REF_COORDS = { lat: 39.47, lon: -0.38 }; // Valencia
const SUN_DISTANCE = 500;

const sunService = new SunCalculationService();

export const ThreeScene3D: FC<ThreeScene3DProps> = (props) => {
  // ╔══════════════════════════════════════════════════════════════════════════════╗
  // ║  ORIGINAL hooks (frozen order – do NOT insert between these)               ║
  // ╚══════════════════════════════════════════════════════════════════════════════╝

  // 1. useCitiesStore – generation / map / building data
  const generationWidth = useCitiesStore(s => s.generationWidth);
  const generationHeight = useCitiesStore(s => s.generationHeight);
  const mapData = useCitiesStore(s => s.mapData);
  const buildings = useCitiesStore(s => s.buildings);
  const status = useCitiesStore(s => s.generation.status);
  const phase = useCitiesStore(s => s.generation.phase);
  const progress = useCitiesStore(s => s.generation.progress);
  const seed = useCitiesStore(s => s.seed);
  const hoverBuilding = useCitiesStore(s => s.hoverBuilding);

  // 2. useCitiesStore – day/night cycle values
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);

  // 3. useState – scene group
  const [sceneGroup, setSceneGroup] = useState<THREE.Group | null>(null);

  // 4. useRef – cache tracking
  const cacheRef = useRef<IndexedDBCityCache | null>(null);
  const gltfCachedRef = useRef(false);

  // 5. useCallback – lazy cache accessor
  const getCache = useCallback(() => {
    if (!cacheRef.current) {
      cacheRef.current = new IndexedDBCityCache();
    }
    return cacheRef.current;
  }, []);

  // 6. useMemo – sky sun position
  const skySunPosition = useMemo(() => {
    if (sunAngle !== undefined && sunElevation !== undefined) {
      const altRad = sunElevation * (Math.PI / 180);
      const azRad = sunAngle * (Math.PI / 180);
      return new THREE.Vector3(
        SUN_DISTANCE * Math.cos(altRad) * Math.sin(azRad),
        SUN_DISTANCE * Math.sin(altRad),
        SUN_DISTANCE * Math.cos(altRad) * Math.cos(azRad),
      );
    }
    const pos = sunService.getSunPosition3D(REF_COORDS, new Date(), SUN_DISTANCE);
    return new THREE.Vector3(pos.x, pos.y, pos.z);
  }, [sunAngle, sunElevation]);

  // 7. useMemo – sky config
  const skyConfig = useMemo(() => ({
    sunPosition: skySunPosition,
    turbidity: 2,
    rayleigh: 1,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.8,
  }), [skySunPosition]);

  // 8. useCitiesStore – scene nodes + light overrides
  const sceneNodes = useCitiesStore(s => s.sceneNodes);
  const sunColor = useCitiesStore(s => s.sunColor);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);

  // 9. useMemo – lights config
  const lightsConfig = useMemo(() => {
    const ambientNode = sceneNodes.find(n => n.schemaType === 'ambient-light');
    const dirNode = sceneNodes.find(n => n.schemaType === 'directional-light');

    const altRad = (sunElevation ?? 35) * (Math.PI / 180);
    const azRad = (sunAngle ?? 135) * (Math.PI / 180);
    const dist = 500;

    // Directional light position: prefer sceneNode direction when available
    const sunPos = new THREE.Vector3();
    const dirStrX = dirNode?.values?.directionX;
    const dirStrY = dirNode?.values?.directionY;
    const dirStrZ = dirNode?.values?.directionZ;
    if (
      dirStrX !== undefined &&
      dirStrY !== undefined &&
      dirStrZ !== undefined
    ) {
      // sceneNode direction is light→scene; negate for three.js position
      sunPos.set(
        -(dirStrX as number),
        -(dirStrY as number),
        -(dirStrZ as number),
      ).normalize().multiplyScalar(dist);
    } else {
      // Fall back to computing from sunAngle (azimuth) and sunElevation
      sunPos.set(
        dist * Math.cos(altRad) * Math.sin(azRad),
        dist * Math.sin(altRad),
        dist * Math.cos(altRad) * Math.cos(azRad),
      );
    }

    // Ambient color: prefer sceneNode color, else store-derived
    const ambientNodeColor = ambientNode?.values?.color as string | undefined;
    const isNight = (sunElevation ?? 35) < 0;
    const ambientColorFromStore = sunColor ?? '#404060';
    const ambientColor = ambientNodeColor ?? (isNight ? '#1a1a3e' : ambientColorFromStore);

    const ambientInt = isNight ? (ambientIntensity ?? 0.2) * 0.5 : (ambientIntensity ?? 0.3);

    return {
      ambient: {
        color: ambientColor,
        intensity: ambientInt,
      },
      directional: {
        color: sunColor ?? '#ffffff',
        intensity: isNight ? 0 : (directionalIntensity ?? 0.8),
        position: sunPos,
      },
    };
  }, [sunAngle, sunElevation, sunColor, ambientIntensity, directionalIntensity, sceneNodes]);

  // 10. useMemo – scanner enabled flag
  const scannerEnabled = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    return (buildingNode?.values?.scannerEnabled as boolean) ?? false;
  }, [sceneNodes]);

  // Scanner activation: Theatre toggle OR building selection (read at render time via getState)
  const effectiveScannerActive = scannerEnabled || (
    !!useCitiesFilterStore.getState().selectedBuildingId && !scannerEnabled
  );

  // 11. useMemo – scanner params
  const scannerParams = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    const vals = buildingNode?.values ?? {};
    return {
      scanColor: (vals.scanColor as string) ?? '#00ccff',
      scanSpeed: (vals.scanSpeed as number) ?? 0.7,
      dotColor: (vals.dotColor as string) ?? '#436e84',
      dotDensity: (vals.dotDensity as number) ?? 12,
      dotOpacity: (vals.dotOpacity as number) ?? 0.4,
    };
  }, [sceneNodes]);

  // 12. useRef – original materials (for scanner restore)
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material>>(new Map());

  // 13. useEffect – apply / remove scanner material on ALL buildings
  useEffect(() => {
    if (!sceneGroup) return;

    const meshes: THREE.Mesh[] = [];
    sceneGroup.traverse(child => {
      if (child instanceof THREE.Mesh && child.userData.buildingId) {
        meshes.push(child);
      }
    });

    if (effectiveScannerActive) {
      for (const mesh of meshes) {
        if (!originalMaterialsRef.current.has(mesh)) {
          originalMaterialsRef.current.set(mesh, mesh.material as THREE.Material);
        }
        const scannerMat = createBuildingScannerMaterial();
        scannerMat.uniforms.uScanColor.value = new THREE.Color(scannerParams.scanColor);
        scannerMat.uniforms.uScanSpeed.value = scannerParams.scanSpeed;
        scannerMat.uniforms.uDotColor.value = new THREE.Color(scannerParams.dotColor);
        scannerMat.uniforms.uDotDensity.value = scannerParams.dotDensity;
        scannerMat.uniforms.uDotOpacity.value = scannerParams.dotOpacity;
        scannerMat.uniforms.uBuildingHeight.value = (mesh.userData.buildingHeight as number) ?? 20;
        const bh = (mesh.userData.buildingHeight as number) ?? 20;
        scannerMat.uniforms.uScanRangeMax.value = bh * 1.1;
        mesh.material = scannerMat;
      }
    } else {
      for (const mesh of meshes) {
        const orig = originalMaterialsRef.current.get(mesh);
        if (orig) {
          (mesh.material as THREE.Material)?.dispose();
          mesh.material = orig;
        }
      }
      originalMaterialsRef.current.clear();
    }
  }, [effectiveScannerActive, scannerParams, sceneGroup]);

  // 14. useRef – scanner start time (single ref, no scannerActiveRef/scannerTimeRef)
  const scannerStartRef = useRef(0);

  // 15. useEffect – reset scanner timer when activation state changes
  useEffect(() => {
    if (effectiveScannerActive) {
      scannerStartRef.current = performance.now() / 1000;
    }
  }, [effectiveScannerActive]);

  // 16. useCallback – per-frame update (scan progress)
  const handleFrame = useCallback((_delta: number) => {
    if (effectiveScannerActive && sceneGroup) {
      const elapsed = performance.now() / 1000 - scannerStartRef.current;
      updateScannerTime([sceneGroup], elapsed, true);
    }
  }, [effectiveScannerActive, sceneGroup]);

  // 17. useEffect – generation done → convertToThreeScene + background cache
  useEffect(() => {
    if (status !== 'done' || !mapData || buildings.length === 0) return;
    if (gltfCachedRef.current) return;

    const data = mapData as GeneratedMapData;
    const blds = buildings as Building[];

    const { group } = convertToThreeScene(blds, data);
    setSceneGroup(group);

    gltfCachedRef.current = true;
    exportSceneToGLTF(group)
      .then(buffer => {
        const cache = getCache();
        return cache.get(seed).then(entry => {
          if (entry) {
            return cache.put({ ...entry, gltfBuffer: buffer });
          }
        });
      })
      .catch(err => {
        console.warn('[ThreeScene3D] GLTF cache write failed:', err);
        gltfCachedRef.current = false;
      });
  }, [status, mapData, buildings, seed, getCache]);

  // 18. useEffect – reset scene + cache flag on seed change
  useEffect(() => {
    gltfCachedRef.current = false;
    setSceneGroup(null);
  }, [seed]);

  // 19. useEffect – load from IndexedDB cache on mount / seed change
  useEffect(() => {
    const cache = getCache();
    cache.get(seed).then(entry => {
      if (entry?.gltfBuffer) {
        loadGLTFFromBuffer(entry.gltfBuffer).then(group => {
          setSceneGroup(group);
          gltfCachedRef.current = true;
        }).catch(() => {
          gltfCachedRef.current = false;
        });
      }
    });
  }, [seed, getCache]);

  // 20. useCallback – building hover handler
  const handleBuildingHover = useCallback(
    (buildingId: string | null) => {
      hoverBuilding(buildingId);
    },
    [hoverBuilding],
  );

  // 21. useCallback – building click handler
  const handleBuildingClick = useCallback(
    (buildingId: string) => {
      useCitiesFilterStore.getState().setSelectedBuildingId(buildingId);
    },
    [],
  );

  // ╔══════════════════════════════════════════════════════════════════════════════╗
  // ║  NEW hooks (appended after original – safe to add more here)               ║
  // ╚══════════════════════════════════════════════════════════════════════════════╝

  // a. useDayNightCycle – drives store sunAngle/sunElevation
  useDayNightCycle();

  // b. useCitiesStore – createDefaultScene action
  const createDefaultScene = useCitiesStore(s => s.createDefaultScene);

  // c. useRef – guard against double creation
  const createDefaultSceneCalled = useRef(false);

  // d. useEffect – create default scene nodes if empty
  useEffect(() => {
    if (sceneNodes.length === 0 && !createDefaultSceneCalled.current) {
      createDefaultSceneCalled.current = true;
      createDefaultScene();
    }
  }, [sceneNodes.length, createDefaultScene]);

  // e. useMemo – shadow config from sceneNodes
  const shadowConfig = useMemo(() => {
    const shadowNode = sceneNodes.find(n => n.schemaType === 'shadow-settings');
    if (!shadowNode) return undefined;
    const vals = shadowNode.values;
    return {
      enabled: (vals.enabled as boolean) ?? true,
      mapSize: Number((vals.mapSize as string) ?? '2048'),
      bias: (vals.bias as number) ?? 0.005,
      pcfRadius: (vals.pcfRadius as number) ?? 3,
    };
  }, [sceneNodes]);

  // f. useMemo – fog from sceneNodes
  const fog = useMemo(() => {
    const fogNode = sceneNodes.find(n => n.schemaType === 'fog');
    if (!fogNode) return undefined;
    const vals = fogNode.values;
    return {
      enabled: (vals.enabled as boolean) ?? true,
      color: (vals.color as string) ?? '#f0ece0',
      density: (vals.density as number) ?? 0.0002,
      near: (vals.near as number) ?? 50,
      far: (vals.far as number) ?? 800,
    };
  }, [sceneNodes]);

  // g. useMemo – tone mapping from sceneNodes
  const toneMapping = useMemo(() => {
    const tmNode = sceneNodes.find(n => n.schemaType === 'tone-mapping');
    if (!tmNode) return undefined;
    const vals = tmNode.values;
    return {
      exposure: (vals.exposure as number) ?? 1.2,
      contrast: (vals.contrast as number) ?? 1.0,
      saturation: (vals.saturation as number) ?? 1.0,
    };
  }, [sceneNodes]);

  // h. useMemo – scene background from fog color
  const sceneBackground = useMemo(() => {
    const fogNode = sceneNodes.find(n => n.schemaType === 'fog');
    if (fogNode) {
      const vals = fogNode.values;
      const enabled = (vals.enabled as boolean) ?? true;
      if (enabled && vals.color) {
        return vals.color as string;
      }
    }
    return undefined;
  }, [sceneNodes]);

  // k. useEffect – building material reactivity (color / opacity from sceneNodes)
  useEffect(() => {
    if (!sceneGroup) return;

    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    if (!buildingNode) return;

    const targetColor = buildingNode.values.color as string | undefined;
    const targetOpacity = buildingNode.values.opacity as number | undefined;

    if (!targetColor && targetOpacity === undefined) return;

    sceneGroup.traverse(child => {
      if (!(child instanceof THREE.Mesh) || !child.userData.buildingId) return;

      if (scannerEnabled) {
        // Update saved original material so scanner restoration picks up the new values
        const original = originalMaterialsRef.current.get(child);
        if (original && original instanceof THREE.MeshStandardMaterial) {
          if (targetColor) original.color.set(targetColor);
          if (targetOpacity !== undefined) {
            original.opacity = targetOpacity;
            original.transparent = targetOpacity < 1;
            original.needsUpdate = true;
          }
        }
        return;
      }

      // Direct material update
      if (targetColor && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.color.set(targetColor);
      }
      if (targetOpacity !== undefined) {
        child.material.opacity = targetOpacity;
        child.material.transparent = targetOpacity < 1;
        child.material.needsUpdate = true;
      }
    });
  }, [sceneGroup, sceneNodes, effectiveScannerActive]);

  // l. useCitiesFilterStore – selected building ID
  const selectedBuildingId = useCitiesFilterStore(s => s.selectedBuildingId);

  // m. useMemo – unselected building opacity
  const unselectedOpacity = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    return (buildingNode?.values?.unselectedOpacity as number) ?? 0.15;
  }, [sceneNodes]);

  // n. useRef – original opacities (for restore when selection clears)
  const originalOpacitiesRef = useRef<Map<THREE.Mesh, number>>(new Map());

  // o. useEffect – dim / restore non-selected buildings
  useEffect(() => {
    if (!sceneGroup) return;
    // When scanner is active (from Theatre) without selection, skip opacity dimming
    if (scannerEnabled && !selectedBuildingId) {
      originalOpacitiesRef.current.clear();
      return;
    }

    const meshes: THREE.Mesh[] = [];
    sceneGroup.traverse(child => {
      if (child instanceof THREE.Mesh && child.userData.buildingId) {
        meshes.push(child);
      }
    });

    if (selectedBuildingId) {
      for (const mesh of meshes) {
        const isSelected = mesh.userData.buildingId === selectedBuildingId;
        const mat = mesh.material as THREE.MeshStandardMaterial | null;
        if (!mat || !('opacity' in mat)) continue;

        if (!originalOpacitiesRef.current.has(mesh)) {
          originalOpacitiesRef.current.set(mesh, mat.opacity);
        }

        if (isSelected) {
          const orig = originalOpacitiesRef.current.get(mesh) ?? 1;
          mat.opacity = orig;
          mat.transparent = orig < 1;
        } else {
          mat.opacity = unselectedOpacity;
          mat.transparent = unselectedOpacity < 1;
        }
        mat.needsUpdate = true;
      }
    } else {
      for (const mesh of meshes) {
        const orig = originalOpacitiesRef.current.get(mesh);
        if (orig !== undefined) {
          const mat = mesh.material as THREE.MeshStandardMaterial | null;
          if (mat && 'opacity' in mat) {
            mat.opacity = orig;
            mat.transparent = orig < 1;
            mat.needsUpdate = true;
          }
        }
      }
      originalOpacitiesRef.current.clear();
    }
  }, [selectedBuildingId, sceneGroup, scannerEnabled, unselectedOpacity]);

  // p. useCallback – canvas double-click handler (clear selection)
  const handleCanvasDoubleClick = useCallback(() => {
    useCitiesFilterStore.getState().setSelectedBuildingId(null);
  }, []);

  // ── Scene objects (ground + city) ─────────────────────────────────────────────
  const sceneObjects = useMemo(() => {
    const objects: THREE.Object3D[] = [];

    // Ground plane
    const worldW = generationWidth;
    const worldH = generationHeight;
    const groundGeo = new THREE.PlaneGeometry(worldW * 1.5, worldH * 1.5);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(worldW / 2, -1, -worldH / 2);
    ground.receiveShadow = true;
    objects.push(ground);

    if (sceneGroup) {
      sceneGroup.position.set(0, 0, 0);
      objects.push(sceneGroup);
    }

    return objects;
  }, [generationWidth, generationHeight, sceneGroup]);

  return (
    <>
      <ThreeMap
        sceneObjects={sceneObjects}
        onBuildingHover={handleBuildingHover}
        onBuildingClick={handleBuildingClick}
        onCanvasDoubleClick={handleCanvasDoubleClick}
        sky={skyConfig}
        lights={lightsConfig}
        fog={fog}
        toneMapping={toneMapping}
        shadowConfig={shadowConfig}
        sceneBackground={sceneBackground}
        onTheatreToggle={props.onTheatreToggle}
        onFrame={handleFrame}
      />
      {/* UI Overlays - reused/adapted from DeckGLMap */}
      <MapOverlay
        mapLoaded={true}
        generationStatus={status}
        generationPhase={phase}
        generationProgress={progress}
        seed={seed}
      />
      <CssEffectsOverlay effects={[]} />
      <BuildingFilterOverlay />
      <BuildingTooltipOverlay />
    </>
  );
};
