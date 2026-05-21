/**
 * DeckGLMap — 3D City Rendering with deck.gl layers + Mapbox basemap
 *
 * All data layers (buildings, roads, parks, water) are deck.gl GeoJsonLayers
 * rendered via MapboxOverlay (IControl). Mapbox GL JS provides the basemap,
 * terrain, fog, and native lighting.
 *
 * Uses Zustand store directly.
 */

import { useEffect, useMemo, useCallback, useState } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import type { LayersList, Effect } from '@deck.gl/core';
import { mapboxFog, mapboxSetLights } from '../../Utils/mapboxLighting';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';
import { DeckGlControls, useDeckGlWidgets, MapControls } from './DeckGlControls';

import {
  buildSceneGraphPipeline,
  ShadowMapEffect,
} from '../../../Presentation/SceneGraph/buildSceneGraphPipeline';
import type { SceneContext } from '../../../Presentation/SceneGraph/types';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useMapControls } from '../../Utils/useMapControls';
import { useOrbitCamera } from '../../Hooks/useOrbitCamera';
import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
} from '../../../Infrastructure/Adapters/GeoJsonAdapter';

import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';
import { DeckGLOverlay } from './DeckGLOverlay';
import { GeocoderControl } from './GeocoderControl';
import { BuildingFilterControl } from './BuildingFilterControl';
import { BuildingTooltipControl } from './BuildingTooltipControl';
import { CssEffectsOverlay } from './CssEffectsOverlay';
import './buildingFilterControl.css';
import MapOverlay from './MapOverlay';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

type MapStyleKey = keyof typeof MAP_STYLES;

const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

// ============================================================================
// Main Component
// ============================================================================

export function DeckGLMap({ onTheatreToggle }: { onTheatreToggle?: () => void }) {
  // deck.gl widgets from centralized hook (ZoomWidget, CompassWidget, StatsWidget)
  const widgets = useDeckGlWidgets();
  // Stable ShadowMapEffect — lives for the lifetime of this component.
  // Pipeline calls setProps() on it each render; never recreated so the FBO persists.
  // NOTE: stored as a plain const (not useRef) so it's available on first render
  // and can be used inside useMemo without the "refs during render" warning.
  const shadowEffect = useMemo(() => new ShadowMapEffect({ lightDirection: [0, 0, 1] }), []);
  // === Zustand store ===
  const buildings = useCitiesStore(s => s.buildings);
  const mapData = useCitiesStore(s => s.mapData);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const generationStatus = useCitiesStore(s => s.generation.status);
  const generationPhase = useCitiesStore(s => s.generation.phase);
  const generationProgress = useCitiesStore(s => s.generation.progress);

  const seed = useCitiesStore(s => s.seed);
  const buildingFilters = useCitiesStore(s => s.buildingFilters);
  const selectedBuildingId = useCitiesStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const scannerEnabled = useCitiesStore(
    s =>
      (s.sceneNodes.find(n => n.schemaType === 'building-mesh')?.values
        ?.scannerEnabled as boolean) ?? false,
  );

  const mapStyle = useCitiesStore(s => s.mapStyle);

  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const fogColor = useCitiesStore(s => s.fogColor);

  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);

  // Scene graph nodes
  const sceneNodes = useCitiesStore(s => s.sceneNodes);

  // Helper: read a scene node's value by schema type
  const getNodeValue = useCallback(
    (schemaType: string, key: string, fallback: unknown = undefined) => {
      const node = sceneNodes.find(n => n.schemaType === schemaType);
      return node?.values?.[key] ?? fallback;
    },
    [sceneNodes],
  );

  // === Shared map controls (camera sync + lifecycle) ===
  const { viewState, setViewState, mapLoaded, mapInstance, mapContainerRef, onLoad } =
    useMapControls({
      defaultCoords: DEFAULT_COORDS,
      initialZoom: 14,
      initialPitch: 45,
    });

  // === Orbit around selected building ===
  // orbitPaused: user took manual control — orbit stops but selection is kept.
  // Resets to false whenever selectedBuildingId changes (new building selected → new flyTo → orbit resumes).
  const selectBuilding = useCitiesStore(s => s.selectBuilding);
  const [orbitPaused, setOrbitPaused] = useState(false);
  // Reset orbitPaused when building selection changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (orbitPaused) setOrbitPaused(false);
  }, [selectedBuildingId, orbitPaused]);
  useOrbitCamera(mapInstance, selectedBuildingId !== null && mapLoaded && !orbitPaused, () =>
    setOrbitPaused(true),
  );

  // === Compute center for data projection ===
  const center = geoCoordinates ?? DEFAULT_COORDS;

  // === Convert data to GeoJSON ===
  // Buildings: ALL buildings always — filtering happens on GPU via DataFilterExtension.
  // BuildingFilterControl computes its own filteredBuildings for the result list + badge.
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
  // deck.gl layers — now from scene graph schemas (each *-mesh schema's
  // toDeckGlLayers produces the actual layers with extrusion + material).
  // ==========================================================================

  const scannerActive = scannerEnabled || selectedBuildingId !== null;

  const sceneCtx: SceneContext = useMemo(
    () => ({
      center: [center.lon, center.lat] as [number, number],
      zoom: viewState.zoom,
      getSunDirection: () => SunCalculationService.getSunDirection(sunAngle, sunElevation),
      sunElevation,
      geoJsonData: geoJsonData ?? undefined,
      selectedBuildingId,
      hoveredBuildingId,
      scannerActive,
      buildingFilters,
      shadowsEnabled: getNodeValue('shadow-settings', 'enabled', true) as boolean,
    }),
    [
      center,
      viewState.zoom,
      sunAngle,
      sunElevation,
      geoJsonData,
      getNodeValue,
      selectedBuildingId,
      hoveredBuildingId,
      scannerActive,
      buildingFilters,
    ],
  );

  const pipeline = useMemo(
    () => buildSceneGraphPipeline(sceneNodes, sceneCtx, shadowEffect),
    [sceneNodes, sceneCtx, shadowEffect],
  );

  const effects: Effect[] = pipeline.effects;
  const sceneLayers: LayersList = pipeline.layers;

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
      console.warn('[DeckGLMap] setFog not available:', _e);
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
  // Tone-mapping: apply CSS filter to the map container
  // ==========================================================================
  const toneMapFilter = useMemo(() => {
    const exposure = getNodeValue('tone-mapping', 'exposure', 1.0) as number;
    const contrast = getNodeValue('tone-mapping', 'contrast', 1.0) as number;
    const saturation = getNodeValue('tone-mapping', 'saturation', 1.0) as number;
    return `brightness(${exposure}) contrast(${contrast}) saturate(${saturation})`;
  }, [getNodeValue]);

  // ==========================================================================
  // Render
  // ==========================================================================

  return (
    <div
      ref={mapContainerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        filter: toneMapFilter,
      }}
    >
      <Map
        initialViewState={viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        mapStyle={MAP_STYLES[mapStyle as MapStyleKey] as string}
        mapboxAccessToken={MAPBOX_TOKEN}
        onLoad={onLoad}
        style={{ width: '100%', height: '100%' }}
      >
        <DeckGLOverlay
          layers={sceneLayers}
          effects={effects}
          widgets={widgets}
          onClick={info => {
            // Root deck.gl onClick fires for every click (layer handlers run first).
            // If the picked object is not a building, deselect.
            if (!(info.object as any)?.properties?.buildingId) {
              selectBuilding(null);
            }
          }}
        />
        <BuildingFilterControl />
        <BuildingTooltipControl />
      </Map>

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
      {/* CssEffectsOverlay — only vignette, tone-mapping is on the container */}
      <CssEffectsOverlay effects={pipeline.cssEffects.filter(fx => fx.key !== 'tone-mapping')} />
    </div>
  );
}
