/**
 * DeckGLScene3D — 3D City Rendering with Deck.gl + Zustand
 *
 * Smart wrapper around DeckGLMap. Handles:
 *  - City generation lifecycle (cache/generate)
 *  - Day/night cycle + scanner
 *  - Store subscriptions → data processing → deck.gl scene pipeline
 *  - Mapbox terrain, fog, and lighting side effects
 *  - Supplementary UI controls (geocoder, filter panel, overlays)
 *
 * DeckGLMap receives everything as props (stateless).
 */

import { Box } from '@mantine/core';
import { useEffect, useMemo, useRef, useCallback } from 'react';
import { useMapGeneration } from '../../Hooks/useMapGeneration';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { useScannerTime } from '../../Hooks/useScannerTime';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { useMapControls } from '../../Hooks/useMapControls';

import { ProgressOverlay } from '../ProgressOverlay/ProgressOverlay';
import { DeckGLMap } from './DeckGLMap';
import { GeocoderControl } from './GeocoderControl';
import { MapControls, DeckGlControls } from './DeckGlControls';
import MapOverlay from './MapOverlay';
import { CssEffectsOverlay } from './CssEffectsOverlay';
import { BuildingFilterControl } from './BuildingFilterControl';
import { BuildingTooltipControl } from './BuildingTooltipControl';

import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
} from '../../../Infrastructure/Adapters/GeoJsonAdapter';

import { buildSceneGraphPipeline } from '../../SceneGraph/buildSceneGraphPipeline';
import type { SceneContext } from '../../SceneGraph/types';
import { SCENE_ELEMENT_SCHEMAS } from '../../SceneGraph/sceneElementSchemas';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';
import { mapboxFog, mapboxSetLights } from '../../Utils/mapboxLighting';
import type { Layer, Effect } from '@deck.gl/core';

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

type MapStyleKey = keyof typeof MAP_STYLES;

// ============================================================================
// Component
// ============================================================================

export function DeckGLScene3D({ onTheatreToggle }: { onTheatreToggle?: () => void }) {
  // ==========================================================================
  // Day/Night cycle + Scanner
  // ==========================================================================

  useDayNightCycle();

  const scannerEnabled = useCitiesStore(
    s =>
      (s.sceneNodes.find(n => n.schemaType === 'building-mesh')?.values
        ?.scannerEnabled as boolean) ?? false,
  );
  const hasSelectedBuilding = useCitiesFilterStore(s => s.selectedBuildingId !== null);
  useScannerTime(scannerEnabled || hasSelectedBuilding);

  // ==========================================================================
  // Map controls hub (camera, lifecycle, orbit, shadows)
  // ==========================================================================

  const {
    viewState,
    mapLoaded,
    mapInstance,
    mapContainerRef,
    onLoad,
    onMove,
    onClick,
    shadowEffect,
    setOrbitEnabled,
  } = useMapControls({
    defaultCoords: DEFAULT_COORDS,
    initialZoom: 14,
    initialPitch: 45,
    buildingSelectionEnabled: true,
  });

  // ==========================================================================
  // Store subscriptions
  // ==========================================================================

  const buildings = useCitiesStore(s => s.buildings);
  const mapData = useCitiesStore(s => s.mapData);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const generationStatus = useCitiesStore(s => s.generation.status);
  const generationPhase = useCitiesStore(s => s.generation.phase);
  const generationProgress = useCitiesStore(s => s.generation.progress);
  const seed = useCitiesStore(s => s.seed);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const mapStyle = useCitiesStore(s => s.mapStyle);
  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const fogColor = useCitiesStore(s => s.fogColor);
  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);
  const sceneNodes = useCitiesStore(s => s.sceneNodes);
  const selectedBuildingId = useCitiesFilterStore(s => s.selectedBuildingId);

  // Re-enable orbit when a new building is selected
  useEffect(() => {
    if (selectedBuildingId && mapLoaded) {
      setOrbitEnabled(true);
    }
  }, [selectedBuildingId, mapLoaded, setOrbitEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // ==========================================================================
  // Helper: read scene node value by schema type
  // ==========================================================================

  const getNodeValue = useCallback(
    (schemaType: string, key: string, fallback: unknown = undefined) => {
      const node = sceneNodes.find(n => n.schemaType === schemaType);
      return node?.values?.[key] ?? fallback;
    },
    [sceneNodes],
  );

  // ==========================================================================
  // GeoJSON data conversion
  // ==========================================================================

  const center = geoCoordinates ?? DEFAULT_COORDS;

  const geoJsonData = useMemo(() => {
    if (buildings.length === 0 && (!mapData || mapData.parks.length === 0)) {
      return null;
    }
    return {
      buildings: buildings.length > 0 ? buildingsToGeoJson(buildings, center) : null,
      roads: mapData ? roadsToGeoJson(mapData.roads, center) : null,
      parks: mapData && mapData.parks.length > 0 ? parksToGeoJson(mapData.parks, center) : null,
      river:
        mapData && mapData.riverPolygon.length > 0
          ? riverToGeoJson(mapData.riverPolygon, center)
          : null,
      seaPolygon:
        mapData && mapData.seaPolygon.length > 0
          ? seaPolygonToGeoJson(mapData.seaPolygon, center)
          : null,
    };
  }, [buildings, mapData, center]);

  // ==========================================================================
  // Scene context + deck.gl pipeline
  // ==========================================================================

  const scannerActive = scannerEnabled || selectedBuildingId !== null;

  const sceneCtx: SceneContext = useMemo(
    () => ({
      center: [center.lon, center.lat] as [number, number],
      getSunDirection: () => SunCalculationService.getSunDirection(sunAngle, sunElevation),
      sunElevation,
      geoJsonData: geoJsonData ?? undefined,
      selectedBuildingId,
      hoveredBuildingId,
      scannerActive,
      shadowsEnabled: getNodeValue('shadow-settings', 'enabled', true) as boolean,
    }),
    [
      center,
      sunAngle,
      sunElevation,
      geoJsonData,
      getNodeValue,
      selectedBuildingId,
      hoveredBuildingId,
      scannerActive,
    ],
  );

  // Non-building nodes (roads, parks, river, sea, lights, effects)
  const nonBuildingNodes = useMemo(
    () => sceneNodes.filter(n => n.schemaType !== 'building-mesh'),
    [sceneNodes],
  );

  const pipeline = useMemo(
    () => buildSceneGraphPipeline(nonBuildingNodes, sceneCtx, shadowEffect),
    [nonBuildingNodes, sceneCtx, shadowEffect],
  );

  const effects: Effect[] = pipeline.effects;

  // Building layers — buildingFilters are read directly from the filter store
  // in sceneElementSchemas.toDeckGlLayers to avoid re-rendering on every filter change.
  const buildingLayers = useMemo(() => {
    const buildingNode = sceneNodes.find(n => n.schemaType === 'building-mesh');
    if (!buildingNode || !buildingNode.enabled) return [];
    const schema = SCENE_ELEMENT_SCHEMAS['building-mesh'];
    if (!schema?.toDeckGlLayers) return [];
    return schema.toDeckGlLayers(buildingNode, sceneCtx) as Layer[];
  }, [sceneNodes, sceneCtx]);

  // Combined layers: pipeline (non-building) + filtered building layers
  const sceneLayers = useMemo(
    () => [...pipeline.layers, ...buildingLayers],
    [pipeline, buildingLayers],
  );

  // ==========================================================================
  // Mapbox: Terrain
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    const terrainEnabled = getNodeValue('terrain', 'enabled', true) as boolean;
    const terrainExaggeration = getNodeValue('terrain', 'exaggeration', 1.0) as number;

    if (terrainEnabled && mapStyle !== 'clean_standard' && mapStyle !== 'game') {
      try {
        if (!map.getSource('mapbox-dem')) {
          map.addSource('mapbox-dem', {
            type: 'raster-dem',
            url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
          });
        }
        map.setTerrain({ source: 'mapbox-dem', exaggeration: terrainExaggeration });
      } catch (_e) {
        // Some style types (e.g. openfree) don't support terrain
      }
    } else if (!terrainEnabled) {
      if (map.getTerrain()) map.setTerrain(null);
    }
  }, [mapInstance, mapLoaded, mapStyle, sceneNodes, getNodeValue]);

  // ==========================================================================
  // Mapbox: Fog
  // ==========================================================================

  useEffect(() => {
    if (!mapInstance || !mapLoaded) return;
    try {
      mapboxFog(mapInstance, { fogDensity, fogNear, fogFar, fogColor });
    } catch (_e) {
      console.warn('[DeckGLScene3D] setFog not available:', _e);
    }
  }, [mapInstance, mapLoaded, fogDensity, fogNear, fogFar, fogColor]);

  // ==========================================================================
  // Mapbox: Lights synchronized with SunCalc (basemap only)
  // ==========================================================================

  useEffect(() => {
    if (!mapInstance || !mapLoaded) return;
    try {
      const enableShadows = getNodeValue('shadow-settings', 'enabled', true) as boolean;
      mapboxSetLights(mapInstance, {
        sunAngle,
        sunElevation,
        enableShadows,
        ambientIntensity,
        directionalIntensity,
      });
    } catch (_e) {
      // OpenFreeMap doesn't support setLights
    }
  }, [
    mapInstance,
    mapLoaded,
    sunAngle,
    sunElevation,
    sceneNodes,
    ambientIntensity,
    directionalIntensity,
    getNodeValue,
  ]);

  // ==========================================================================
  // Tone-mapping: CSS filter on the map container
  // ==========================================================================

  const toneMapFilter = useMemo(() => {
    const exposure = getNodeValue('tone-mapping', 'exposure', 1.0) as number;
    const contrast = getNodeValue('tone-mapping', 'contrast', 1.0) as number;
    const saturation = getNodeValue('tone-mapping', 'saturation', 1.0) as number;
    return `brightness(${exposure}) contrast(${contrast}) saturate(${saturation})`;
  }, [getNodeValue]);

  // ==========================================================================
  // Generation lifecycle (same as before)
  // ==========================================================================

  const { status, phase, progress, error, generate, cancel, loadFromCache } = useMapGeneration();
  const seed_val = useCitiesStore(s => s.seed);
  const buildingsConfig = useCitiesStore(s => s.buildingsConfig);
  const roadsConfig = useCitiesStore(s => s.roadsConfig);
  const coastlineConfig = useCitiesStore(s => s.coastlineConfig);
  const riverConfig = useCitiesStore(s => s.riverConfig);
  const parksConfig = useCitiesStore(s => s.parksConfig);
  const generationWidth = useCitiesStore(s => s.generationWidth);
  const generationHeight = useCitiesStore(s => s.generationHeight);
  const generationAttempted = useRef(false);

  // Use refs to avoid stale closures while keeping [] deps
  const initParamsRef = useRef({
    buildings,
    status,
    seed: seed_val,
    roadsConfig,
    buildingsConfig,
    coastlineConfig,
    riverConfig,
    parksConfig,
    generationWidth,
    generationHeight,
  });

  const generateRef = useRef(generate);
  const loadFromCacheRef = useRef(loadFromCache);

  // Sync refs after render to avoid mutating refs during render
  useEffect(() => {
    initParamsRef.current = {
      buildings,
      status,
      seed: seed_val,
      roadsConfig,
      buildingsConfig,
      coastlineConfig,
      riverConfig,
      parksConfig,
      generationWidth,
      generationHeight,
    };
    generateRef.current = generate;
    loadFromCacheRef.current = loadFromCache;
  }, [
    buildings,
    status,
    seed_val,
    roadsConfig,
    buildingsConfig,
    coastlineConfig,
    riverConfig,
    parksConfig,
    generationWidth,
    generationHeight,
    generate,
    loadFromCache,
  ]);

  // Try to load from cache on mount, then generate if needed
  useEffect(() => {
    const init = async () => {
      if (generationAttempted.current) return;
      generationAttempted.current = true;

      const {
        buildings,
        status,
        seed,
        roadsConfig,
        buildingsConfig,
        coastlineConfig,
        riverConfig,
        parksConfig,
        generationWidth: initWidth,
        generationHeight: initHeight,
      } = initParamsRef.current;

      // If we already have buildings loaded, skip
      if (buildings.length > 0) {
        console.log('[DeckGLScene3D] Buildings already loaded, skipping generation');
        return;
      }

      // Try to load from IndexedDB cache
      if (status === 'idle') {
        console.log('[DeckGLScene3D] Trying to load seed from cache:', seed);
        const cacheHit = await loadFromCacheRef.current(seed);
        if (cacheHit) {
          console.log('[DeckGLScene3D] Cache hit, city restored from IndexedDB');
          return;
        }
        console.log('[DeckGLScene3D] Cache miss, generating new city');
      }

      // Generate if no cache hit
      if (status === 'idle' || status === 'error') {
        generateRef.current({
          seed,
          width: initWidth,
          height: initHeight,
          roads: roadsConfig,
          buildings: buildingsConfig,
          coastline: coastlineConfig,
          river: riverConfig,
          parks: parksConfig,
        });
      }
    };

    init();
  }, []);

  // ==========================================================================
  // Resolve map style URL
  // ==========================================================================

  const resolvedStyle = MAP_STYLES[mapStyle as MapStyleKey] as string;

  // ==========================================================================
  // Render
  // ==========================================================================

  return (
    <Box
      style={{
        display: 'flex',
        height: '100%',
        width: '100%',
        minHeight: 0,
        minWidth: 0,
        position: 'relative',
      }}
    >
      {status === 'generating' && (
        <ProgressOverlay phase={phase} progress={progress} onCancel={cancel} />
      )}
      {status === 'error' && (
        <Box
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '20px',
          }}
        >
          <p style={{ color: 'var(--mantine-color-error)' }}>Generation failed</p>
          {error && (
            <p
              style={{
                color: 'var(--mantine-color-dimmed)',
                fontSize: '12px',
                maxWidth: '400px',
                textAlign: 'center',
              }}
            >
              {error}
            </p>
          )}
          <button
            onClick={() =>
              generate({
                seed: seed_val,
                width: generationWidth,
                height: generationHeight,
                roads: roadsConfig,
                buildings: buildingsConfig,
                coastline: coastlineConfig,
                river: riverConfig,
                parks: parksConfig,
              })
            }
            style={{ marginTop: '12px', padding: '8px 16px', cursor: 'pointer' }}
          >
            Retry
          </button>
        </Box>
      )}

      <div
        ref={mapContainerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          filter: toneMapFilter,
        }}
      >
        <DeckGLMap
          layers={sceneLayers}
          effects={effects}
          viewState={viewState}
          onViewStateChange={onMove}
          onLoad={onLoad}
          onClick={onClick}
          mapLoaded={mapLoaded}
          mapStyle={resolvedStyle}
        >
          <BuildingFilterControl />
          <BuildingTooltipControl />
        </DeckGLMap>

        {/* Supplementary controls rendered outside the Map component */}
        <GeocoderControl mapInstance={mapInstance} mapLoaded={mapLoaded} />
        <MapControls mapInstance={mapInstance} />
        <DeckGlControls onTheatreToggle={onTheatreToggle} />
        <MapOverlay
          mapLoaded={mapLoaded}
          generationStatus={generationStatus}
          generationPhase={generationPhase}
          generationProgress={generationProgress}
          seed={seed}
        />
        <CssEffectsOverlay
          effects={pipeline.cssEffects.filter(fx => fx.key !== 'tone-mapping')}
        />
      </div>
    </Box>
  );
}
