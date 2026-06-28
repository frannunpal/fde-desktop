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
import { exportSceneToGLTF } from '../../SceneGraph/gltfUtils';
import { IndexedDBCityCache } from '../../../Infrastructure/Adapters/IndexedDBCityCache';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { getProcessingQueue } from '../../../Infrastructure/Services/ProcessingQueue';
import { callGenerate } from '../../../Infrastructure/Stores/generateCallbackRef';
import { buildThreeJsNonGeoObjects } from '../../SceneGraph/buildThreeJsScene';
import type { Building } from '../../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../../Application/Ports/IMapGenerator';
import { ThreeMap } from './ThreeMap';
import MapOverlay from '../DeckGLMap/MapOverlay';
import { CssEffectsOverlay } from '../DeckGLMap/CssEffectsOverlay';
import { BuildingFilterOverlay } from './BuildingFilterOverlay';
import { BuildingTooltipOverlay } from './BuildingTooltipOverlay';
import { useLoadingQueueStore } from '../../../Infrastructure/Stores/loadingQueueStore';
import { LoadingOverlay, Box } from '@mantine/core';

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

/**
 * Dynamic vignette overlay that respects the Theatre vignetteIntensity and
 * vignetteOffset controls, while also modulating intensity by day/night.
 *
 * Both the alpha and the stop positions are driven via CSS custom properties
 * updated imperatively from a store subscription, so React doesn't re-render
 * this component (and rebuild the gradient string) ~60×/s during transitions.
 *
 * Alpha formula (replicated from ThreeRenderer.effects.test):
 *   t = lerp(day→night) over 20° band around horizon
 *   dayNightFactor = 1 + t  → 1 (day) to 2 (night)
 *   finalAlpha = clamp(vignetteIntensity * dayNightFactor, 0, 1)
 *
 * Offset maps to gradient stops:
 *   innerStop = vignetteOffset * 50   (0→0%, 0.3→15%, 1→50%)
 *   outerStop = vignetteOffset * 50 + 50 (0→50%, 0.3→65%, 1→100%)
 */
function DynamicVignette() {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    setEnabled(useCitiesStore.getState().vignetteEnabled ?? true);
    return useCitiesStore.subscribe(() => {
      setEnabled(useCitiesStore.getState().vignetteEnabled ?? true);
    });
  }, []);
  useEffect(() => {
    const apply = () => {
      const el = ref.current;
      if (!el) return;
      const s = useCitiesStore.getState();
      const sunElevation = s.sunElevation;
      const vignetteIntensity = s.vignetteIntensity ?? 0.0425;
      const vignetteOffset = s.vignetteOffset ?? 0.3;

      // Alpha: Theatre intensity × day/night modulation
      const t =
        sunElevation != null
          ? 1 - Math.min(1, Math.max(0, (sunElevation + 10) / 20))
          : 0;
      const dayNightFactor = 1 + t;
      const alpha = Math.min(1, Math.max(0, vignetteIntensity * dayNightFactor));

      // Stops: vignetteOffset controls where the darkening starts/ends
      const innerStop = Math.min(100, Math.max(0, vignetteOffset * 50));
      const outerStop = Math.min(100, Math.max(0, vignetteOffset * 50 + 50));

      el.style.setProperty('--vignette-alpha', alpha.toFixed(3));
      el.style.setProperty('--vignette-inner', `${innerStop.toFixed(0)}%`);
      el.style.setProperty('--vignette-outer', `${outerStop.toFixed(0)}%`);
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);
  if (!enabled) return null;
  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 10,
        // The CSS variables are updated imperatively above; the gradient string
        // itself never changes so the browser keeps it composited.
        background:
          'radial-gradient(ellipse at center, transparent var(--vignette-inner, 15%), rgba(0,0,0,var(--vignette-alpha, 0.2)) var(--vignette-outer, 65%))',
      }}
    />
  );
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

  // 2. (removed) sunAngle / sunElevation selectors — Sky and lights read
  // these directly from the store imperatively now (ReactiveSky,
  // ShadowDirLight, ReactiveAmbientLight). ThreeScene3D no longer needs to
  // re-render when these change.

  // 3. useState – scene group (from buildThreeJsScene pipeline)
  const [sceneGroup, setSceneGroup] = useState<THREE.Group | null>(null);
  // Filter version counter — bumped when filter changes to trigger geometry regeneration
  const [filterVersion, setFilterVersion] = useState(0);

  // 4. useRef – cache tracking
  const cacheRef = useRef<IndexedDBCityCache | null>(null);
  const gltfCachedRef = useRef(false);
  // Guards against re-enqueuing the same task when the effect re-runs because
  // of unrelated dep changes (sceneNodes, getCache) after generation already
  // completed once. Reset by the seed-change effect.
  const geometryEnqueuedRef = useRef(false);
  const cacheLoadEnqueuedRef = useRef(false);

  // 5. useCallback – lazy cache accessor
  const getCache = useCallback(() => {
    if (!cacheRef.current) {
      cacheRef.current = new IndexedDBCityCache();
    }
    return cacheRef.current;
  }, []);

  // 6. useMemo – sky sun position (initial snapshot only; ReactiveSky tracks
  // subsequent changes via store.subscribe so we don't need to recompute here).
  const skySunPosition = useMemo(() => {
    const s = useCitiesStore.getState();
    if (s.sunAngle !== undefined && s.sunElevation !== undefined) {
      const altRad = s.sunElevation * (Math.PI / 180);
      const azRad = s.sunAngle * (Math.PI / 180);
      return new THREE.Vector3(
        SUN_DISTANCE * Math.cos(altRad) * Math.sin(azRad),
        SUN_DISTANCE * Math.sin(altRad),
        SUN_DISTANCE * Math.cos(altRad) * Math.cos(azRad),
      );
    }
    const pos = sunService.getSunPosition3D(REF_COORDS, new Date(), SUN_DISTANCE);
    return new THREE.Vector3(pos.x, pos.y, pos.z);
  }, []);

  // 7. useMemo – sky config (initial shader params only; ReactiveSky updates
  // sunPosition imperatively. The shader-param props themselves only change
  // when the user edits Theatre sliders — which is rare and acceptable to
  // trigger a re-render of SceneContent).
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

  // 8. useCitiesStore – scene nodes (structural). The animated light values
  // (sunColor, ambientColor, ambientIntensity, directionalIntensity, sunAngle,
  // sunElevation) are NOT subscribed here anymore — the reactive light wrappers
  // in ThreeRenderer read them from the store directly so this component does
  // not need to re-render on every rAF tick of the day/night cycle.
  const sceneNodes = useCitiesStore(s => s.sceneNodes);

  // ── PASO 3: nodeMap — single O(n) scan shared by all downstream memos ────────
  // sceneNodes changes on structural edits (Theatre) and during rAF lighting
  // animation (FIELD_TO_NODE writes). This single scan replaces 9 separate
  // sceneNodes.find() calls that each paid O(n) per render cycle.
  const nodeMap = useMemo(() => {
    const m: Record<string, (typeof sceneNodes)[number]> = {};
    for (const n of sceneNodes) m[n.schemaType] = n;
    return m;
  }, [sceneNodes]);

  // 9. useMemo – lightsConfig is now only a "presence" hint for ThreeRenderer
  // to decide whether to mount the reactive light wrappers (which then read
  // colors/intensities/positions from the store imperatively). Values left
  // as placeholders for back-compat with the props type.
  const ambientEnabled = nodeMap['ambient-light']?.enabled ?? true;
  const dirEnabled = nodeMap['directional-light']?.enabled ?? true;
  const lightsConfig = useMemo(() => {
    const ambient = ambientEnabled ? { color: '#99bbdd', intensity: 0.3 } : undefined;
    const directional = dirEnabled
      ? {
          color: '#ffffff',
          intensity: 0.8,
          position: new THREE.Vector3(0, 1, 0),
        }
      : undefined;
    return { ambient, directional };
  }, [ambientEnabled, dirEnabled]);

  // 10. useMemo – scanner enabled flag
  // Theatre writes to the store (citiesStore.scannerEnabled). The
  // building-mesh sceneNode also carries scannerEnabled for the deck.gl
  // pipeline, but Three.js reads the store directly — the sceneNode default
  // (false) would otherwise shadow the Theatre value.
  const storeScannerEnabled = useCitiesStore(s => s.scannerEnabled);
  const storeScanColor = useCitiesStore(s => s.scanColor);
  const storeScanSpeed = useCitiesStore(s => s.scanSpeed);
  const storeDotColor = useCitiesStore(s => s.dotColor);
  const storeDotDensity = useCitiesStore(s => s.dotDensity);
  const storeDotOpacity = useCitiesStore(s => s.dotOpacity);

  const scannerEnabled = storeScannerEnabled;

  // 11. useMemo – scanner params (includes city-wide max height so every
  // building's sweep finishes at the same time and restarts in sync).
  // Reads from the flat store directly (Theatre writes here), not from the
  // building-mesh sceneNode (which carries deck.gl defaults).
  const scannerParams = useMemo(() => {
    const cityMaxHeight = buildings.reduce((max, b) => (b.height > max ? b.height : max), 0);
    return {
      scanColor: storeScanColor,
      scanSpeed: storeScanSpeed,
      dotColor: storeDotColor,
      // Slider exposes 2-24 (per-cell density from the old deck.gl extension);
      // the new shader reads dotDensity as dots-per-world-unit, so divide by 48
      // → slider mid-range (~12) maps to 0.25 dots/m, readable at default zoom.
      dotDensity: storeDotDensity / 48,
      dotOpacity: storeDotOpacity,
      cityMaxHeight: cityMaxHeight > 0 ? cityMaxHeight * 1.05 : undefined,
    };
  }, [
    buildings,
    buildings,
    storeScanColor,
    storeScanSpeed,
    storeDotColor,
    storeDotDensity,
    storeDotOpacity,
  ]);

  // 12. Selected building ID + hovered building ID (from UI store)
  const selectedBuildingId = useCitiesUIStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesUIStore(s => s.hoveredBuildingId);

  // Scanner activation: Theatre toggle OR any building selected (reactive).
  // When a building is selected, ALL buildings render with the scanner effect.
  const effectiveScannerActive = scannerEnabled || !!selectedBuildingId;

  // a. Geometry error state (declared early — used by generation useEffect below)
  const [geometryError, setGeometryError] = useState<string | null>(null);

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

    // Apply active filter indices so only visible buildings are merged
    const filteredIndices = useCitiesUIStore.getState().filteredBuildingIndices;
    const effectiveBlds =
      filteredIndices.length > 0
        ? blds.filter((_, i) => filteredIndices.includes(i))
        : blds;

    // Skip if already loaded from cache, or if this seed already enqueued.
    if (gltfCachedRef.current) return;
    if (geometryEnqueuedRef.current) return;
    geometryEnqueuedRef.current = true;

    const queue = getProcessingQueue();

    queue.add({
      name: 'geometry-generate',
      userFriendlyName: 'Building city geometry...',
      execute: async (onProgress, _signal) => {
        try {
          // Build three.js city geometry (filtered)
          const { group: cityGroup } = convertToThreeScene(effectiveBlds, data, {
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
          // Mark cached AFTER successful geometry build so the guard doesn't
          // prevent retry if this task throws.
          gltfCachedRef.current = true;
          setGeometryError(null); // clear any previous error
          onProgress(100);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Geometry generation failed';
          console.error('[ThreeScene3D] Geometry generation error:', err);
          setGeometryError(msg);
          // Reset guard refs so a retry is possible (user can retry or next seed triggers reset)
          geometryEnqueuedRef.current = false;
          onProgress(100);
        }
      },
    });

    // Background GLTF cache write (fire-and-forget)
    // NB: This runs convertToThreeScene SYNCHRONOUSLY. If it throws
    // (degenerate geometry, triangulation failure), queue.runAll() below
    // would never run and the city would not render. Wrap in try/catch.
    let cacheGroup: THREE.Group | null = null;
    try {
      const result = convertToThreeScene(effectiveBlds, data);
      cacheGroup = result.group;
    } catch (err) {
      console.warn('[ThreeScene3D] GLTF cache pre-processing failed:', err);
      // Non-fatal — the geometry-generate task handles the actual geometry.
      // We just can't save the GLTF cache this time.
    }
    if (cacheGroup) {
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
        });
    }

    queue.runAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, mapData, buildings, seed, getCache, sceneNodes, filterVersion]);

  // 18. useEffect – reset scene + cache flag on seed change
  /* eslint-disable react-hooks/set-state-in-effect -- deliberate reset on seed change */
  useEffect(() => {
    gltfCachedRef.current = false;
    geometryEnqueuedRef.current = false;
    cacheLoadEnqueuedRef.current = false;
    setGeometryError(null);
    setSceneGroup(null);
  }, [seed]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // 18b. useEffect – reset scene + cache when filter indices change
  const filteredIndices = useCitiesUIStore(s => s.filteredBuildingIndices);
  const filterInitializedRef = useRef(false);
  useEffect(() => {
    // Skip initial mount: filteredIndices starts empty, filled by recalculateFilters
    if (!filterInitializedRef.current) {
      if (filteredIndices.length === 0) return;
      filterInitializedRef.current = true;
      // First fill: indices match building count, no real filter change
      if (filteredIndices.length === buildings.length && buildings.length > 0) return;
    }

    // Invalidate cache flags so geometry regenerates with filtered/unfiltered buildings
    gltfCachedRef.current = false;
    geometryEnqueuedRef.current = false;
    cacheLoadEnqueuedRef.current = false;
    setGeometryError(null);
    setSceneGroup(null);
    setFilterVersion(v => v + 1);
  }, [filteredIndices, buildings.length]);

  // 19. useEffect – load from IndexedDB cache via queue
  useEffect(() => {
    if (cacheLoadEnqueuedRef.current) return;
    cacheLoadEnqueuedRef.current = true;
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
          // GLTF cache is currently disabled.
          // Always rebuild geometry from scratch via the geometry-generate task.
          onProgress(100);
          return;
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
  const handleBuildingClick = useCallback((buildingId: string) => {
    const currentSelected = useCitiesUIStore.getState().selectedBuildingId;
    // Toggle: if same building clicked, deselect; otherwise select new one
    useCitiesUIStore
      .getState()
      .setSelectedBuildingId(currentSelected === buildingId ? null : buildingId);
  }, []);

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

  // b. useDayNightCycle – drives store sunAngle/sunElevation
  useDayNightCycle();

  // c. useCitiesStore – createDefaultScene action
  const createDefaultScene = useCitiesStore(s => s.createDefaultScene);

  // d. useRef – guard against double creation
  const createDefaultSceneCalled = useRef(false);

  // e. useEffect – create default scene nodes if empty
  useEffect(() => {
    if (sceneNodes.length === 0 && !createDefaultSceneCalled.current) {
      createDefaultSceneCalled.current = true;
      createDefaultScene();
    }
  }, [sceneNodes.length, createDefaultScene]);

  // f. useMemo – shadow config from nodeMap
  const shadowConfig = useMemo(() => {
    const shadowNode = nodeMap['shadow-settings'];
    if (!shadowNode) return undefined;
    const vals = shadowNode.values;
    return {
      enabled: (vals.enabled as boolean) ?? true,
      mapSize: Number((vals.mapSize as string) ?? '2048'),
      bias: (vals.bias as number) ?? 0.005,
      pcfRadius: (vals.pcfRadius as number) ?? 3,
    };
  }, [nodeMap]);

  // f. useMemo – fog from nodeMap + animated store fields
  // fogColor/fogNear/fogFar are animated by useDayNightCycle via FIELD_TO_NODE
  // into the sceneNode AND the flat store fields in parallel. Reading from the
  // flat store fields here avoids depending on sceneNodes for animated values.
  const fogColor = useCitiesStore(s => s.fogColor);
  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const fog = useMemo(() => {
    const fogNode = nodeMap['fog'];
    if (!fogNode) return undefined;
    return {
      enabled: (fogNode.values.enabled as boolean) ?? true,
      color: fogColor ?? (fogNode.values.color as string) ?? '#f0ece0',
      density: fogDensity ?? (fogNode.values.density as number) ?? 0.0002,
      near: fogNear ?? (fogNode.values.near as number) ?? 50,
      far: fogFar ?? (fogNode.values.far as number) ?? 800,
    };
  }, [nodeMap, fogColor, fogDensity, fogNear, fogFar]);

  // g. useMemo – tone mapping from nodeMap + animated store field
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const toneMapping = useMemo(() => {
    const tmNode = nodeMap['tone-mapping'];
    if (!tmNode) return undefined;
    return {
      exposure: toneMappingExposure ?? (tmNode.values.exposure as number) ?? 1.2,
    };
  }, [nodeMap, toneMappingExposure]);

  // g2. Paso 4 – non-geometry objects (point-light, camera-light, sun-light,
  // custom-geojson, primitive-mesh, …).
  //
  // THREE.js light objects are stable across the rAF cycle: we only recreate
  // the list when the *structural* set of non-geo nodes changes (add/remove/
  // enable-toggle). Animated values (sunAngle, sunElevation) are injected via
  // getSunDirection callback so the light direction updates in-place without
  // triggering a new array.
  //
  // Structural fingerprint: "id:enabled" pairs for non-geo schema types only.
  const NON_GEO_TYPES = [
    'point-light',
    'camera-light',
    'sun-light',
    'custom-geojson',
    'spot-light',
    'rect-area-light',
    'hemisphere-light',
    'primitive-mesh',
  ] as const;
  const nonGeoFingerprint = useMemo(() => {
    return sceneNodes
      .filter(n => (NON_GEO_TYPES as readonly string[]).includes(n.schemaType))
      .map(n => `${n.id}:${n.enabled}`)
      .join('|');
    // NON_GEO_TYPES is a module-level constant — stable reference, not needed in deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneNodes]);

  const sceneNonGeoObjects = useMemo(() => {
    const refCoords = useCitiesStore.getState().geoCoordinates ?? { lat: 39.47, lon: -0.38 };
    // getSunDirection / sunElevation are read from the live store each call
    // (sun-light / shadow-camera placement use them), so the day/night cycle
    // updates them without triggering this memo to recompute.
    return buildThreeJsNonGeoObjects(sceneNodes, {
      center: [refCoords.lon, refCoords.lat],
      getSunDirection: () => {
        const s = useCitiesStore.getState();
        return SunCalculationService.getSunDirection(s.sunAngle ?? 180, s.sunElevation ?? 50);
      },
      sunElevation: useCitiesStore.getState().sunElevation,
    });
    // Depend on fingerprint (structural), not sceneNodes reference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonGeoFingerprint]);

  // h. useMemo – scene background from fog color (reads store flat field directly)
  const sceneBackground = useMemo(() => {
    const fogNode = nodeMap['fog'];
    if (fogNode && ((fogNode.values.enabled as boolean) ?? true)) {
      return fogColor ?? (fogNode.values.color as string) ?? undefined;
    }
    return undefined;
  }, [nodeMap, fogColor]);

  // i. useMemo – auto-rotation from nodeMap
  const autoRotate = useMemo(() => {
    return (nodeMap['camera']?.values?.autoRotate as boolean) ?? false;
  }, [nodeMap]);

  // l. useCitiesUIStore – selected building ID (moved to hook 12 for scanner dep)

  // m. useMemo – unselected building opacity from nodeMap
  const unselectedOpacity = useMemo(() => {
    return (nodeMap['building-mesh']?.values?.unselectedOpacity as number) ?? 0.15;
  }, [nodeMap]);

  // n. useCallback – canvas double-click handler (clear selection)
  const handleCanvasDoubleClick = useCallback(() => {
    useCitiesUIStore.getState().setSelectedBuildingId(null);
  }, []);

  // ── Paso 2: Ground plane — stable memo; only recreates if city dimensions change ──
  const groundPlane = useMemo(() => {
    const GROUND_SIZE = 10000;
    const groundGeo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.name = 'Ground';
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -1, 0);
    ground.receiveShadow = true;
    return ground;
    // generationWidth/Height intentionally omitted — ground is city-size-independent
  }, []);

  // ── Scene objects (ground + city from pipeline) ──────────────────────────
  const sceneObjects = useMemo(() => {
    const objects: THREE.Object3D[] = [groundPlane];

    // Non-geometry objects from sceneNodes (lights + custom-geojson)
    for (const obj of sceneNonGeoObjects) {
      objects.push(obj);
    }

    if (sceneGroup) {
      sceneGroup.position.set(0, 0, 0);
      objects.push(sceneGroup);
    }

    return objects;
  }, [groundPlane, sceneGroup, sceneNonGeoObjects]);

  // ── Readiness gate ──
  // ThreeMap is ALWAYS mounted (Canvas R3F alive from the start) so the
  // WebGL context is created once and doesn't get lost on re-generation.
  // The LoadingOverlay covers the canvas until the city geometry is ready.
  // This mirrors DeckGLMap's pattern: mount the renderer early, populate
  // when data is ready.
  const isCityReady = sceneGroup !== null && status === 'done';
  const showLoadingOverlay = !isCityReady;

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative' }}>
      <LoadingOverlay
        visible={showLoadingOverlay}
        zIndex={100}
        overlayProps={{ blur: 2, backgroundOpacity: 0.8 }}
        loaderProps={{
          children: (
            <div style={{ textAlign: 'center', color: '#ccc', padding: 20 }}>
              {geometryError && !queueIsRunning ? (
                <div>
                  <div style={{ fontSize: 18, marginBottom: 8, color: '#f66' }}>
                    Failed to build city view
                  </div>
                  <div style={{ fontSize: 12, marginBottom: 12, color: '#f99' }}>
                    {geometryError}
                  </div>
                  <button
                    onClick={() => {
                      setGeometryError(null);
                      gltfCachedRef.current = false;
                      geometryEnqueuedRef.current = false;
                      // Force re-generation via the global callback registered by CitiesApp
                      callGenerate();
                    }}
                    style={{
                      padding: '8px 16px',
                      background: '#555',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 4,
                      cursor: 'pointer',
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : queueIsRunning && queueCurrentTask ? (
                <>
                  <div style={{ fontSize: 18, marginBottom: 8 }}>
                    {queueCurrentTask.userFriendlyName}
                  </div>
                  <div
                    style={{
                      width: 200,
                      height: 4,
                      background: '#333',
                      borderRadius: 2,
                      margin: '0 auto',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${queueCurrentTask.progress}%`,
                        height: '100%',
                        background: '#6af',
                        transition: 'width 0.3s',
                      }}
                    />
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 18 }}>Loading city...</div>
              )}
            </div>
          ),
        }}
      />
      {/* ThreeMap is ALWAYS rendered so the R3F Canvas is created once. */}
      <ThreeMap
        sceneObjects={sceneObjects}
        onBuildingHover={handleBuildingHover}
        onBuildingClick={handleBuildingClick}
        onBuildingDoubleClick={handleBuildingDoubleClick}
        onCanvasDoubleClick={handleCanvasDoubleClick}
        onTheatreToggle={props.onTheatreToggle}
        sky={skyConfig}
        lights={lightsConfig}
        fog={fog}
        toneMapping={toneMapping}
        shadowConfig={shadowConfig}
        sceneBackground={sceneBackground}
        flyToTarget={derivedFlyTo}
        autoRotate={autoRotate}
        unselectedOpacity={unselectedOpacity}
        hoveredBuildingId={hoveredBuildingId}
        selectedBuildingId={selectedBuildingId}
        scannerActive={effectiveScannerActive}
        scannerParams={scannerParams}
      />
      {/* UI Overlays (rendered outside ThreeMap, positioned absolute) */}
      <MapOverlay
        mapLoaded={isCityReady}
        generationStatus={status}
        generationPhase={phase}
        generationProgress={progress}
        seed={seed}
      />
      <CssEffectsOverlay effects={[]} />
      <DynamicVignette />
      <BuildingFilterOverlay />
      <BuildingTooltipOverlay />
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
    </Box>
  );
};
