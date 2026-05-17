/**
 * DeckGLMap — 3D City Rendering with deck.gl layers + Mapbox basemap
 *
 * All data layers (buildings, roads, parks, water) are deck.gl GeoJsonLayers
 * rendered via MapboxOverlay (IControl). Mapbox GL JS provides the basemap,
 * terrain, fog, and native lighting.
 *
 * Uses Zustand store directly.
 */

import { useEffect, useMemo, useCallback } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { GeoJsonLayer, SolidPolygonLayer } from '@deck.gl/layers';
import type { LayersList, Effect } from '@deck.gl/core';
import { SunLightingExtension } from '../../Effects';
import { mapboxFog, mapboxSetLights } from '../../Utils/mapboxLighting';
import { SunCalculationService } from '../../../Application/UseCases/SunCalculationService';

import { buildSceneGraphPipeline } from '../../../Presentation/SceneGraph/buildSceneGraphPipeline';
import type { SceneContext } from '../../../Presentation/SceneGraph/types';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useMapboxControls } from '../../Utils/useMapboxControls';
import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
} from '../../../Infrastructure/Adapters/GeoJsonAdapter';

import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';
import { DeckGLOverlay } from './DeckGLOverlay';
import { BuildingFilterControl } from './BuildingFilterControl';
import { BuildingTooltipControl } from './BuildingTooltipControl';
import { CssEffectsOverlay } from './CssEffectsOverlay';
import { applyBuildingFilters } from '../../../Infrastructure/Adapters/applyBuildingFilters';
import './buildingFilterControl.css';
import MapOverlay from './MapOverlay';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

type MapStyleKey = keyof typeof MAP_STYLES;

const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

// ============================================================================
// Helpers
// ============================================================================

/** Convert hex color string (#rrggbb) to [r, g, b] tuple */
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [128, 128, 128];
  return [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)];
}

// ============================================================================
// Main Component
// ============================================================================

export function DeckGLMap() {
  // === Zustand store ===
  const buildings = useCitiesStore(s => s.buildings);
  const mapData = useCitiesStore(s => s.mapData);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const generationStatus = useCitiesStore(s => s.generation.status);
  const generationPhase = useCitiesStore(s => s.generation.phase);
  const generationProgress = useCitiesStore(s => s.generation.progress);

  const seed = useCitiesStore(s => s.seed);
  const buildingFilters = useCitiesStore(s => s.buildingFilters);

  const mapStyle = useCitiesStore(s => s.mapStyle);

  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const fogColor = useCitiesStore(s => s.fogColor);

  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const sunColor = useCitiesStore(s => s.sunColor);
  const enableShadows = useCitiesStore(s => s.enableShadows);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);
  const setSunColor = useCitiesStore(s => s.setSunColor);
  const setSunAngle = useCitiesStore(s => s.setSunAngle);
  const setSunElevation = useCitiesStore(s => s.setSunElevation);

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

  // === Shared map controls (camera sync + all UI controls) ===
  const { viewState, setViewState, mapLoaded, mapInstance, mapContainerRef, onLoad } =
    useMapboxControls({
      defaultCoords: DEFAULT_COORDS,
      initialZoom: 14,
      initialPitch: 45,
      mapStyleKey: mapStyle,
    });

  // === Compute center for data projection ===
  const center = geoCoordinates ?? DEFAULT_COORDS;

  // === Filter buildings ===
  const filteredBuildings = useMemo(
    () => applyBuildingFilters(buildings, buildingFilters),
    [buildings, buildingFilters],
  );

  // === Convert data to GeoJSON ===
  const geoJsonData = useMemo(() => {
    if (filteredBuildings.length === 0 && (!mapData || mapData.parks.length === 0)) {
      return null;
    }
    return {
      buildings:
        filteredBuildings.length > 0 ? buildingsToGeoJson(filteredBuildings, center) : null,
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
  }, [filteredBuildings, mapData, center]);

  // ==========================================================================
  // deck.gl layers
  // ==========================================================================

  const layers: LayersList = useMemo(() => {
    const result: LayersList = [];

    // --- Sea / ground plane (bottom layer) ---
    if (geoJsonData?.seaPolygon) {
      const seaColor = hexToRgb(getNodeValue('sea-mesh', 'color', '#1a6ea0') as string);
      const seaOpacity = getNodeValue('sea-mesh', 'opacity', 1) as number;
      result.push(
        new GeoJsonLayer({
          id: 'sea-layer',
          data: geoJsonData.seaPolygon,
          filled: true,
          getFillColor: [seaColor[0], seaColor[1], seaColor[2], 255 * seaOpacity * 0.7],
          stroked: true,
          getLineColor: [20, 80, 138, 255],
          lineWidthUnits: 'pixels',
          getLineWidth: 1,
          updateTriggers: { getFillColor: [seaOpacity] },
        }),
      );
    }

    // --- Parks ---
    if (geoJsonData?.parks) {
      const parkColor = hexToRgb(getNodeValue('park-mesh', 'color', '#50a050') as string);
      const parksOpacity = getNodeValue('park-mesh', 'opacity', 1) as number;
      result.push(
        new GeoJsonLayer({
          id: 'parks-layer',
          data: geoJsonData.parks,
          filled: true,
          getFillColor: [parkColor[0], parkColor[1], parkColor[2], 255 * parksOpacity * 0.6],
          stroked: true,
          getLineColor: [50, 112, 50, 255],
          lineWidthUnits: 'pixels',
          getLineWidth: 1,
          updateTriggers: { getFillColor: [parksOpacity] },
        }),
      );
    }

    // --- River ---
    if (geoJsonData?.river) {
      const riverColor = hexToRgb(getNodeValue('river-mesh', 'color', '#1e78c8') as string);
      const riverOpacity = getNodeValue('river-mesh', 'opacity', 1) as number;
      result.push(
        new GeoJsonLayer({
          id: 'river-layer',
          data: geoJsonData.river,
          filled: true,
          getFillColor: [riverColor[0], riverColor[1], riverColor[2], 255 * riverOpacity * 0.7],
          updateTriggers: { getFillColor: [riverOpacity] },
        }),
      );
    }

    // --- Roads (above water/parks) ---
    if (geoJsonData?.roads) {
      const roadOpacity = getNodeValue('road-mesh', 'opacity', 1) as number;
      const roadColor = hexToRgb(getNodeValue('road-mesh', 'color', '#aaaaaa') as string);
      const roadLineWidth = getNodeValue('road-mesh', 'lineWidth', 2) as number;
      result.push(
        new GeoJsonLayer({
          id: 'roads-layer',
          data: geoJsonData.roads,
          lineWidthUnits: 'pixels',
          getLineColor: () => [roadColor[0], roadColor[1], roadColor[2], 255 * roadOpacity],
          getLineWidth: () => roadLineWidth,
          updateTriggers: { getLineColor: [roadOpacity, roadColor], getLineWidth: [roadLineWidth] },
        }),
      );
    }

    // --- Buildings (on TOP of everything) ---
    // SolidPolygonLayer instead of GeoJsonLayer: GeoJsonLayer does not forward
    // `extensions` to its internal SolidPolygonLayer sub-layer, so the
    // SunLightingExtension shader inject would never apply.
    if (geoJsonData?.buildings) {
      type BuildingFeature = {
        properties: { height: number; color: string };
        geometry: { coordinates: number[][][] };
      };
      const buildingFeatures = geoJsonData.buildings.features as unknown as BuildingFeature[];
      const buildingOpacity = getNodeValue('building-mesh', 'opacity', 1) as number;
      const buildingTint = hexToRgb(getNodeValue('building-mesh', 'color', '#888899') as string);
      const buildingWireframe = getNodeValue('building-mesh', 'wireframe', false) as boolean;
      result.push(
        new SolidPolygonLayer<BuildingFeature>({
          id: 'buildings-3d',
          data: buildingFeatures,
          extruded: true,
          wireframe: buildingWireframe,
          getPolygon: f => f.geometry.coordinates[0] as [number, number][],
          getElevation: f => f.properties.height,
          getFillColor: () => [buildingTint[0], buildingTint[1], buildingTint[2], 255 * buildingOpacity],
          getLineColor: () => [buildingTint[0], buildingTint[1], buildingTint[2], 255 * buildingOpacity],
          updateTriggers: { getFillColor: [buildingOpacity, buildingTint], getLineColor: [buildingWireframe, buildingOpacity, buildingTint] },
          // Neutral material: built-in LightingEffect is disabled so
          // SunLightingExtension handles ALL lighting (ambient + directional)
          // in a single vertex shader pass.
          material: { ambient: 0, diffuse: 0, shininess: 0 },
          extensions: [
            new SunLightingExtension({
              lightDirection: SunCalculationService.getSunDirection(sunAngle, sunElevation),
              ambientIntensity,  // from store, research: 0.05-0.2
              directionalIntensity,  // from store, research: 0.5-2.0
              shadowStrength: 0.4, // Research: 0.35-0.45, más dramático
              shadowTint: [30, 25, 40], // Sombra más oscura y fría
            }),
          ],
        }),
      );
    }

    return result;
  }, [geoJsonData, sceneNodes, getNodeValue, sunAngle, sunElevation]);

  // ==========================================================================
  // deck.gl lighting
  // ==========================================================================

  // Sync sunColor with sunElevation — uses real SunCalc color temperature
  useEffect(() => {
    const currentColor = SunCalculationService.getSunColor(sunElevation);
    if (currentColor !== sunColor) {
      setSunColor(currentColor);
    }
  }, [sunElevation, sunColor, setSunColor]);

  // Sync timeOfDay → sunAngle + sunElevation for the lighting cycle
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  useEffect(() => {
    const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDay(timeOfDay);
    setSunAngle(azimuth);
    setSunElevation(elevation);
  }, [timeOfDay, setSunAngle, setSunElevation]);

  // deck.gl's LightingEffect shadow maps are incompatible with custom shader
  // extensions — the shadow module is not injected into extension-compiled
  // models, producing "shadow_uShadowMap not found" warnings and no shadows.
  // Face shading is handled entirely by SunLightingExtension.
  // Future: schema-driven layers from sceneNodes will replace hardcoded layers.
  const sceneCtx: SceneContext = useMemo(
    () => ({
      center: [center.lon, center.lat] as [number, number],
      zoom: viewState.zoom,
      getSunDirection: () => SunCalculationService.getSunDirection(sunAngle, sunElevation),
      geoJsonData: geoJsonData ?? undefined,
    }),
    [center, viewState.zoom, sunAngle, sunElevation, geoJsonData],
  );

  const pipeline = useMemo(
    () => buildSceneGraphPipeline(sceneNodes, sceneCtx),
    [sceneNodes, sceneCtx],
  );

  const effects: Effect[] = pipeline.effects;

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
    enableShadows,
    ambientIntensity,
    directionalIntensity,
  ]);

  // ==========================================================================
  // Tone-mapping: apply CSS filter to the map container
  // ==========================================================================
  const toneMapFilter = useMemo(() => {
    const exposure = getNodeValue('tone-mapping', 'exposure', 1.0) as number;
    const contrast = getNodeValue('tone-mapping', 'contrast', 1.0) as number;
    const saturation = getNodeValue('tone-mapping', 'saturation', 1.0) as number;
    return `brightness(${exposure}) contrast(${contrast}) saturate(${saturation})`;
  }, [sceneNodes, getNodeValue]);
  // Unused variable kept for future use with DeckGLMap post-processing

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
        <DeckGLOverlay layers={layers} effects={effects} />
        <BuildingFilterControl />
        <BuildingTooltipControl />
      </Map>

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
