/**
 * ThreeScene3D - Smart wrapper that renders cities with three.js
 *
 * Flow (after R3F migration + P0/G):
 *   generation 'done' → build geoJsonData → buildThreeJsScene → sceneObjects → ThreeRenderer
 *   → background: convertToThreeScene → GLTF export → IndexedDB cache
 *
 * Features: Sky (Preetham via drei), shadows, R3F raycaster, ground plane, UI.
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
import { useCitiesUIStore } from '../../../Infrastructure/Stores/citiesUIStore';
import {
  convertToThreeScene,
  getBuildingColorByHeight,
} from '../../SceneGraph/convertToThreeScene';
import { exportSceneToGLTF, loadGLTFFromBuffer } from '../../SceneGraph/gltfUtils';
import { IndexedDBCityCache } from '../../../Infrastructure/Adapters/IndexedDBCityCache';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { getProcessingQueue } from '../../../Infrastructure/Services/ProcessingQueue';
import { buildThreeJsNonGeoObjects } from '../../SceneGraph/buildThreeJsScene';
import type { Building } from '../../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../../Application/Ports/IMapGenerator';
import { ThreeMap } from './ThreeMap';
import MapOverlay from '../DeckGLMap/MapOverlay';
import { CssEffectsOverlay } from '../DeckGLMap/CssEffectsOverlay';
import { BuildingFilterOverlay } from './BuildingFilterOverlay';
import { BuildingTooltipOverlay } from './BuildingTooltipOverlay';
import { useLoadingQueueStore } from '../../../Infrastructure/Stores/loadingQueueStore';
import { ProgressOverlay } from '../ProgressOverlay/ProgressOverlay';

export interface ThreeScene3DProps {
  onTheatreToggle?: () => void;
}

// Reference coordinates for sun position calculation
const REF_COORDS = { lat: 39.47, lon: -0.38 }; // Valencia
const SUN_DISTANCE = 500;

const sunService = new SunCalculationService();

/** Find the world-space center of a building mesh by ID */
function findBuildingCenter(group: THREE.Group, buildingId: string): THREE.Vector3 | null {
  let result: THREE.Vector3 | null = null;
  group.traverse((child: THREE.Object3D) => {
    if (child instanceof THREE.Mesh && child.userData.buildingId === buildingId) {
      const box = new THREE.Box3().setFromObject(child);
      const center = new THREE.Vector3();
      box.getCenter(center);
      result = center;
    }
  });
  return result;
}

export const ThreeScene3D: FC<ThreeScene3DProps> = props => {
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
  const queueIsRunning = useLoadingQueueStore(s => s.isRunning);
  const queueCurrentTask = useLoadingQueueStore(s => s.currentTask);

  // 2. useCitiesStore – day/night cycle values
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);

  // 3. useState – scene group (from buildThreeJsScene pipeline)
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
  const skyTurbidity = useCitiesStore(s => s.skyTurbidity);
  const skyRayleigh = useCitiesStore(s => s.skyRayleigh);
  const skyMieCoefficient = useCitiesStore(s => s.skyMieCoefficient);
  const skyMieDirectionalG = useCitiesStore(s => s.skyMieDirectionalG);
  const skyConfig = useMemo(
    () => ({
      sunPosition: skySunPosition,
      turbidity: skyTurbidity,
      rayleigh: skyRayleigh,
      mieCoefficient: skyMieCoefficient,
      mieDirectionalG: skyMieDirectionalG,
    }),
    [skySunPosition, skyTurbidity, skyRayleigh, skyMieCoefficient, skyMieDirectionalG],
  );

  // 8. useCitiesStore – scene nodes + light overrides
  const sceneNodes = useCitiesStore(s => s.sceneNodes);
  const sunColor = useCitiesStore(s => s.sunColor);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);

  // 9. useMemo – lights config (reactive to sceneNodes)
  // If a sceneNode is disabled or removed, its light is omitted.
  const lightsConfig = useMemo(() => {
    const ambientNode = sceneNodes.find(n => n.schemaType === 'ambient-light' && n.enabled);
    const dirNode = sceneNodes.find(n => n.schemaType === 'directional-light' && n.enabled);

    const dist = 500;

    // Ambient config: only when ambient-light sceneNode exists
    const ambient = ambientNode
      ? {
          color: (ambientNode.values.color as string) ?? sunColor ?? '#404060',
          intensity:
            (sunElevation ?? 35) < 0 ? (ambientIntensity ?? 0.2) * 0.5 : (ambientIntensity ?? 0.3),
        }
      : undefined;

    // Directional config: always follows day/night cycle from sunAngle/sunElevation
    // (sceneNode directionX/Y/Z are ignored here — they serve the deck.gl view.
    //  For Three.js, the sun must follow the sky for shadows and lighting to align.)
    const directional = dirNode
      ? (() => {
          const altRad = (sunElevation ?? 35) * (Math.PI / 180);
          const azRad = (sunAngle ?? 135) * (Math.PI / 180);
          const isNight = (sunElevation ?? 35) < 0;
          return {
            color: (dirNode.values.color as string) ?? sunColor ?? '#ffffff',
            intensity: isNight ? 0 : (directionalIntensity ?? 0.8),
            position: new THREE.Vector3(
              dist * Math.cos(altRad) * Math.sin(azRad),
              dist * Math.sin(altRad),
              dist * Math.cos(altRad) * Math.cos(azRad),
            ),
          };
        })()
      : undefined;

    return { ambient, directional };
  }, [sunAngle, sunElevation, sunColor, ambientIntensity, directionalIntensity, sceneNodes]);

  // 10. useMemo – scanner enabled flag
  const scannerEnabled = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    return (buildingNode?.values?.scannerEnabled as boolean) ?? false;
  }, [sceneNodes]);

  // 11. useMemo – scanner params (includes city-wide max height so every
  // building's sweep finishes at the same time and restarts in sync)
  const scannerParams = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    const vals = buildingNode?.values ?? {};
    const cityMaxHeight = buildings.reduce((max, b) => (b.height > max ? b.height : max), 0);
    return {
      scanColor: (vals.scanColor as string) ?? '#00ccff',
      scanSpeed: (vals.scanSpeed as number) ?? 0.7,
      dotColor: (vals.dotColor as string) ?? '#436e84',
      // Slider exposes 2-24 (per-cell density from the old deck.gl extension);
      // the new shader reads dotDensity as dots-per-world-unit, so divide by 48
      // → slider mid-range (~12) maps to 0.25 dots/m, readable at default zoom.
      dotDensity: ((vals.dotDensity as number) ?? 12) / 48,
      dotOpacity: (vals.dotOpacity as number) ?? 0.4,
      cityMaxHeight: cityMaxHeight > 0 ? cityMaxHeight * 1.05 : undefined,
    };
  }, [sceneNodes, buildings]);

  // 12. Selected building ID + hovered building ID (from UI store)
  const selectedBuildingId = useCitiesUIStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesUIStore(s => s.hoveredBuildingId);

  // Scanner activation: Theatre toggle OR any building selected (reactive).
  // When a building is selected, ALL buildings render with the scanner effect.
  const effectiveScannerActive = scannerEnabled || !!selectedBuildingId;

  // Clear selection on mount so we don't inherit stale state from deck.gl view
  useEffect(() => {
    useCitiesUIStore.getState().setSelectedBuildingId(null);
    useCitiesUIStore.getState().setHoveredBuildingId(null);
  }, []);

  // 13. useEffect – generation done → queue geometry generation task
  useEffect(() => {
    if (status !== 'done' || !mapData || buildings.length === 0) return;

    const data = mapData as GeneratedMapData;
    const blds = buildings as Building[];

    // Skip if already loaded from cache
    if (gltfCachedRef.current) return;

    const queue = getProcessingQueue();

    queue.add({
      name: 'geometry-generate',
      userFriendlyName: 'Building city geometry...',
      execute: async (onProgress, _signal) => {
        // Build three.js city geometry
        const { group: cityGroup } = convertToThreeScene(blds, data, {
          getBuildingColor: getBuildingColorByHeight,
        });
        onProgress(30);

        // Bake rotation into child geometry vertices
        const bakeMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
        cityGroup.children.forEach(child => {
          if ((child as THREE.Mesh).geometry) {
            const mesh = child as THREE.Mesh;
            mesh.geometry.applyMatrix4(bakeMatrix);
            if (mesh.isMesh) mesh.geometry.computeVertexNormals();
          }
          child.position.set(0, 0, 0);
          child.rotation.set(0, 0, 0);
        });
        cityGroup.rotation.set(0, 0, 0);
        onProgress(60);

        // Orange base square
        const cityBaseSize = Math.max(generationWidth, generationHeight) * 1.2;
        const baseGeo = new THREE.PlaneGeometry(cityBaseSize, cityBaseSize);
        const baseMat = new THREE.MeshStandardMaterial({
          color: 0xcc6633,
          roughness: 0.6,
          metalness: 0.1,
        });
        const basePlate = new THREE.Mesh(baseGeo, baseMat);
        basePlate.name = 'Base';
        basePlate.rotation.x = -Math.PI / 2;
        basePlate.position.set(generationWidth / 2, -0.5, -generationHeight / 2);
        basePlate.receiveShadow = true;
        cityGroup.add(basePlate);
        onProgress(80);

        setSceneGroup(cityGroup);
        onProgress(100);
      },
    });

    // Background GLTF cache write (fire-and-forget)
    gltfCachedRef.current = true;
    const { group: cacheGroup } = convertToThreeScene(blds, data);
    exportSceneToGLTF(cacheGroup)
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

    queue.runAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, mapData, buildings, seed, getCache, sceneNodes]);

  // 18. useEffect – reset scene + cache flag on seed change
  useEffect(() => {
    gltfCachedRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSceneGroup(null);
  }, [seed]);

  // 19. useEffect – load from IndexedDB cache via queue
  useEffect(() => {
    const queue = getProcessingQueue();
    let cancelled = false;

    queue.add({
      name: 'cache-load',
      userFriendlyName: 'Loading city from cache...',
      execute: async (onProgress, signal) => {
        const cache = getCache();
        onProgress(10);
        const entry = await cache.get(seed);
        if (signal?.aborted || cancelled) return;

        if (entry?.gltfBuffer) {
          onProgress(40);
          const gltfGroup = await loadGLTFFromBuffer(entry.gltfBuffer);
          if (signal?.aborted || cancelled) return;

          // Bake rotation into children (same as pipeline baking)
          const bakeMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
          gltfGroup.children.forEach(child => {
            if ((child as THREE.Mesh).geometry) {
              const mesh = child as THREE.Mesh;
              mesh.geometry.applyMatrix4(bakeMatrix);
              if (mesh.isMesh) mesh.geometry.computeVertexNormals();
            }
            child.position.set(0, 0, 0);
            child.rotation.set(0, 0, 0);
          });
          gltfGroup.rotation.set(0, 0, 0);
          onProgress(80);

          setSceneGroup(gltfGroup);
          gltfCachedRef.current = true;
        }
        onProgress(100);
      },
    });

    queue.runAll();

    return () => {
      cancelled = true;
    };
  }, [seed, getCache]);

  // 20. useCallback – building hover handler
  const handleBuildingHover = useCallback((buildingId: string | null) => {
    useCitiesUIStore.getState().setHoveredBuildingId(buildingId);
  }, []);

  // 21. useCallback – building click handler (selection only, no fly-to)
  const storeFlyTo = useCitiesStore(s => s.threeFlyToTarget);
  const [flyToTarget, setFlyToTarget] = useState<THREE.Vector3 | null>(null);
  const derivedFlyTo = useMemo(
    () => (storeFlyTo ? new THREE.Vector3(storeFlyTo.x, storeFlyTo.y, storeFlyTo.z) : flyToTarget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [storeFlyTo],
  );
  const handleBuildingClick = useCallback(
    (buildingId: string) => {
      const currentSelected = useCitiesUIStore.getState().selectedBuildingId;
      // Toggle: if same building clicked, deselect; otherwise select new one
      useCitiesUIStore.getState().setSelectedBuildingId(
        currentSelected === buildingId ? null : buildingId,
      );
    },
    [],
  );

  // 21b. useCallback – building double-click handler (select + fly-to)
  const handleBuildingDoubleClick = useCallback(
    (buildingId: string) => {
      useCitiesUIStore.getState().setSelectedBuildingId(buildingId);
      if (sceneGroup) {
        const target = findBuildingCenter(sceneGroup, buildingId);
        if (target) setFlyToTarget(target);
      }
    },
    [sceneGroup],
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
    };
  }, [sceneNodes]);

  // g. useMemo – tone mapping from sceneNodes
  const toneMapping = useMemo(() => {
    const tmNode = sceneNodes.find(n => n.schemaType === 'tone-mapping');
    if (!tmNode) return undefined;
    const vals = tmNode.values;
    return {
      exposure: (vals.exposure as number) ?? 1.2,
    };
  }, [sceneNodes]);

  // g2. useMemo – non-geometry objects from sceneNodes
  // (point-light, camera-light, sun-light, custom-geojson).
  // Uses buildThreeJsNonGeoObjects which calls toThreeJsObjects.
  // Added to sceneObjects for ThreeRenderer to render as R3F JSX.
  const sceneNonGeoObjects = useMemo(() => {
    // Provide a minimal ctx with center for coordinate conversion
    const refCoords = useCitiesStore.getState().geoCoordinates ?? { lat: 39.47, lon: -0.38 };
    return buildThreeJsNonGeoObjects(sceneNodes, {
      center: [refCoords.lon, refCoords.lat],
      // Provide dynamic sun direction so sun-light sceneNode follows
      // the day/night cycle (city coordinates + time of day).
      getSunDirection: () =>
        SunCalculationService.getSunDirection(sunAngle ?? 180, sunElevation ?? 50),
      sunElevation: sunElevation,
    });
  }, [sceneNodes, sunAngle, sunElevation]);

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

  // i. useMemo – auto-rotation from sceneNodes
  const autoRotate = useMemo(() => {
    const camNode = sceneNodes.find(n => n.schemaType === 'camera');
    return (camNode?.values?.autoRotate as boolean) ?? false;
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

      // Direct material update (R3F MeshAdapter reads by reference from origMat)
      if (targetColor && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.color.set(targetColor);
      }
      if (targetOpacity !== undefined) {
        child.material.opacity = targetOpacity;
        child.material.transparent = targetOpacity < 1;
        child.material.needsUpdate = true;
      }
    });
  }, [sceneGroup, sceneNodes, effectiveScannerActive, scannerEnabled]);

  // l. useCitiesUIStore – selected building ID (moved to hook 12 for scanner dep)

  // m. useMemo – unselected building opacity
  const unselectedOpacity = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    return (buildingNode?.values?.unselectedOpacity as number) ?? 0.15;
  }, [sceneNodes]);

  // n. useCallback – canvas double-click handler (clear selection)
  const handleCanvasDoubleClick = useCallback(() => {
    useCitiesUIStore.getState().setSelectedBuildingId(null);
  }, []);

  // ── Scene objects (ground + city from pipeline) ──────────────────────────
  const sceneObjects = useMemo(() => {
    const objects: THREE.Object3D[] = [];

    // Ground plane — large enough to occlude the horizon with fog
    const GROUND_SIZE = 10000;
    const groundGeo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.name = 'Ground';
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -1, 0);
    ground.receiveShadow = true;
    objects.push(ground);

    // Non-geometry objects from sceneNodes (lights + custom-geojson)
    for (const obj of sceneNonGeoObjects) {
      objects.push(obj);
    }

    if (sceneGroup) {
      sceneGroup.position.set(0, 0, 0);
      objects.push(sceneGroup);
    }

    return objects;
  }, [sceneGroup, sceneNonGeoObjects]);

  return (
    <>
      <ThreeMap
        sceneObjects={sceneObjects}
        onBuildingHover={handleBuildingHover}
        onBuildingClick={handleBuildingClick}
        onBuildingDoubleClick={handleBuildingDoubleClick}
        onCanvasDoubleClick={handleCanvasDoubleClick}
        sky={skyConfig}
        lights={lightsConfig}
        fog={fog}
        toneMapping={toneMapping}
        shadowConfig={shadowConfig}
        sceneBackground={sceneBackground}
        onTheatreToggle={props.onTheatreToggle}
        flyToTarget={derivedFlyTo}
        autoRotate={autoRotate}
        unselectedOpacity={unselectedOpacity}
        hoveredBuildingId={hoveredBuildingId}
        selectedBuildingId={selectedBuildingId}
        scannerActive={effectiveScannerActive}
        scannerParams={scannerParams}
      />
      {/* UI Overlays */}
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
      {queueIsRunning && queueCurrentTask && (
        <ProgressOverlay
          taskName={queueCurrentTask.userFriendlyName}
          progress={queueCurrentTask.progress}
        />
      )}
      {seed && (
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            right: 10,
            fontFamily: 'sans-serif',
            background: 'rgba(30, 30, 40, 0.7)',
            color: '#aaa',
            padding: '4px 8px',
            borderRadius: 4,
            fontSize: 11,
          }}
        >
          seed: {seed}
        </div>
      )}
    </>
  );
};
