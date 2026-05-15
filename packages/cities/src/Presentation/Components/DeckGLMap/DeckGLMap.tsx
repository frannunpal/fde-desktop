/**
 * DeckGLMap — 3D City Rendering with Mapbox GL JS native layers
 *
 * All layers (buildings, roads, parks, water) are Mapbox native:
 *  - Buildings: fill-extrusion with native shadow casting via setLights()
 *  - Roads: line layers
 *  - Parks, river, sea: fill layers
 *
 * Uses Zustand store directly. Mapbox GL JS for rendering + lighting.
 * DeckGL removed — shadows handled entirely by Mapbox directional light.
 *
 * Shared setup (camera sync, controls, geocoder flyTo) extracted to useMapboxControls.
 */

import { useEffect, useMemo } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { mapboxFog, mapboxSetLights } from '../../Utils/mapboxLighting';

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
import { applyBuildingFilters } from '../../../Infrastructure/Adapters/applyBuildingFilters';
import './buildingFilterControl.css';
import { ensureSource, ensureLayer } from './mapUtils';
import MapOverlay from './MapOverlay';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

type MapStyleKey = keyof typeof MAP_STYLES;

const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

// ============================================================================
// Types
// ============================================================================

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
  const selectBuilding = useCitiesStore(s => s.selectBuilding);

  const riverOpacity = useCitiesStore(s => s.riverOpacity);
  const parksOpacity = useCitiesStore(s => s.parksOpacity);
  const roadsOpacity = useCitiesStore(s => s.roadsOpacity);
  const seaOpacity = useCitiesStore(s => s.seaOpacity);
  const buildingsOpacity = useCitiesStore(s => s.buildingsOpacity);

  const mapStyle = useCitiesStore(s => s.mapStyle);

  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const fogColor = useCitiesStore(s => s.fogColor);

  const terrainEnabled = useCitiesStore(s => s.terrainEnabled);
  const terrainExaggeration = useCitiesStore(s => s.terrainExaggeration);

  const sunAngle = useCitiesStore(s => s.sunAngle);
  const sunElevation = useCitiesStore(s => s.sunElevation);
  const enableShadows = useCitiesStore(s => s.enableShadows);
  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);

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

  // === Convert data to GeoJSON (uses filtered buildings) ===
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
  // Mapbox: Lights synchronized with SunCalc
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
  // Terrain 3D
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    if (terrainEnabled) {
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
    } else {
      if (map.getTerrain()) map.setTerrain(null);
    }
  }, [mapInstance, mapLoaded, terrainEnabled, terrainExaggeration, mapStyle]);

  // ==========================================================================
  // Mapbox: All native data sources and layers
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded || !geoJsonData) return;
    const m = map; // non-null ref for closures

    // --- Sea / ground plane (bottom layer) ---
    if (geoJsonData.seaPolygon) {
      ensureSource(m, 'sea', geoJsonData.seaPolygon);
      ensureLayer(m, {
        id: 'sea-layer',
        type: 'fill',
        source: 'sea',
        paint: {
          'fill-color': '#1e78c8',
          'fill-opacity': seaOpacity * 0.7,
          'fill-outline-color': '#14508a',
        },
      });
    } else if (m.getLayer('sea-layer')) {
      m.removeLayer('sea-layer');
      if (m.getSource('sea')) m.removeSource('sea');
    }

    // --- Parks ---
    if (geoJsonData.parks) {
      ensureSource(m, 'parks', geoJsonData.parks);
      ensureLayer(m, {
        id: 'parks-layer',
        type: 'fill',
        source: 'parks',
        paint: {
          'fill-color': '#50a050',
          'fill-opacity': parksOpacity * 0.6,
          'fill-outline-color': '#327032',
        },
      });
    } else if (m.getLayer('parks-layer')) {
      m.removeLayer('parks-layer');
      if (m.getSource('parks')) m.removeSource('parks');
    }

    // --- River ---
    if (geoJsonData.river) {
      ensureSource(m, 'river', geoJsonData.river);
      ensureLayer(m, {
        id: 'river-layer',
        type: 'fill',
        source: 'river',
        paint: {
          'fill-color': '#1e78c8',
          'fill-opacity': riverOpacity * 0.7,
        },
      });
    } else if (m.getLayer('river-layer')) {
      m.removeLayer('river-layer');
      if (m.getSource('river')) m.removeSource('river');
    }

    // --- Roads (above water/parks) ---
    if (geoJsonData.roads) {
      ensureSource(m, 'roads', geoJsonData.roads);
      ensureLayer(m, {
        id: 'roads-layer',
        type: 'line',
        source: 'roads',
        paint: {
          'line-color': [
            'match',
            ['get', 'type'],
            'main-road',
            '#3c3c3c',
            'major-road',
            '#505050',
            '#666666',
          ],
          'line-width': ['match', ['get', 'type'], 'main-road', 3, 'major-road', 2, 1],
          'line-opacity': roadsOpacity,
        },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      });
    } else if (m.getLayer('roads-layer')) {
      m.removeLayer('roads-layer');
      if (m.getSource('roads')) m.removeSource('roads');
    }

    // --- Buildings (on TOP of everything) ---
    if (geoJsonData.buildings) {
      ensureSource(m, 'buildings', geoJsonData.buildings);
      ensureLayer(m, {
        id: 'buildings-3d',
        type: 'fill-extrusion',
        source: 'buildings',
        paint: {
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': 0,
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-opacity': buildingsOpacity,
          'fill-extrusion-vertical-gradient': false,
        },
      });
    } else if (m.getLayer('buildings-3d')) {
      m.removeLayer('buildings-3d');
      if (m.getSource('buildings')) m.removeSource('buildings');
    }

    // --- Building click/hover ---
    const handleClick = (e: mapboxgl.MapMouseEvent) => {
      const features = e.features;
      if (features && features.length > 0) {
        const props = features[0].properties;
        if (props) {
          selectBuilding(props.buildingId ?? null);
        }
      }
    };

    const handleMouseEnter = () => {
      m.getCanvas().style.cursor = 'pointer';
    };
    const handleMouseLeave = () => {
      m.getCanvas().style.cursor = '';
    };

    m.on('click', 'buildings-3d', handleClick);
    m.on('mouseenter', 'buildings-3d', handleMouseEnter);
    m.on('mouseleave', 'buildings-3d', handleMouseLeave);

    return () => {
      m.off('click', 'buildings-3d', handleClick);
      m.off('mouseenter', 'buildings-3d', handleMouseEnter);
      m.off('mouseleave', 'buildings-3d', handleMouseLeave);
    };
    // Opacity deps intentionally omitted; the next useEffect handles dynamic paint updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapInstance, mapLoaded, geoJsonData, mapStyle]);

  // ==========================================================================
  // Dynamic paint updates (frequent store changes)
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    try {
      if (map.getLayer('buildings-3d')) {
        map.setPaintProperty('buildings-3d', 'fill-extrusion-opacity', buildingsOpacity);
      }
      if (map.getLayer('roads-layer')) {
        map.setPaintProperty('roads-layer', 'line-opacity', roadsOpacity);
      }
      if (map.getLayer('parks-layer')) {
        map.setPaintProperty('parks-layer', 'fill-opacity', parksOpacity * 0.6);
      }
      if (map.getLayer('river-layer')) {
        map.setPaintProperty('river-layer', 'fill-opacity', riverOpacity * 0.7);
      }
      if (map.getLayer('sea-layer')) {
        map.setPaintProperty('sea-layer', 'fill-opacity', seaOpacity * 0.7);
      }
    } catch (_e) {
      // Layer might not exist yet — ignore
    }
  }, [
    mapInstance,
    mapLoaded,
    buildingsOpacity,
    roadsOpacity,
    parksOpacity,
    riverOpacity,
    seaOpacity,
  ]);

  // ==========================================================================
  // Selected building: green bounding box over full 3D volume
  // ==========================================================================

  const selectedBuildingId = useCitiesStore(s => s.selectedBuildingId);

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    // Clean up previous layers/sources
    for (const id of ['building-selection', 'building-selection-line']) {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }

    if (!selectedBuildingId) return;

    const building = buildings.find(b => b.id === selectedBuildingId);
    if (!building || building.footprint.length < 3) return;

    // Convert footprint to GeoJSON coordinates
    const mPerDegLat = 111320;
    const mPerDegLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
    const coords = building.footprint.map(
      p => [center.lon + p.x / mPerDegLon, center.lat + p.y / mPerDegLat] as [number, number],
    );
    coords.push(coords[0]); // close ring

    const geoJson: GeoJSON.Feature<GeoJSON.Polygon> = {
      type: 'Feature',
      properties: { height: building.height },
      geometry: { type: 'Polygon', coordinates: [coords] },
    };

    // 1) Fill-extrusion on TOP of buildings-3d → green semi-transparent volume
    map.addSource('building-selection', { type: 'geojson', data: geoJson });
    map.addLayer({
      id: 'building-selection',
      type: 'fill-extrusion',
      source: 'building-selection',
      paint: {
        'fill-extrusion-color': '#00ff66',
        'fill-extrusion-opacity': 0.3,
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': 0,
        'fill-extrusion-vertical-gradient': false,
      },
    });

    // 2) Green outline at ground level
    map.addSource('building-selection-line', { type: 'geojson', data: geoJson });
    map.addLayer({
      id: 'building-selection-line',
      type: 'line',
      source: 'building-selection-line',
      paint: { 'line-color': '#00ff66', 'line-width': 3, 'line-opacity': 1 },
      layout: { 'line-cap': 'round', 'line-join': 'round' },
    });
  }, [mapInstance, mapLoaded, selectedBuildingId, buildings, center]);

  // ==========================================================================
  // Render
  // ==========================================================================

  return (
    <div ref={mapContainerRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Map
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        mapStyle={MAP_STYLES[mapStyle as MapStyleKey] as string}
        mapboxAccessToken={MAPBOX_TOKEN}
        interactiveLayerIds={['buildings-3d']}
        onLoad={onLoad}
        style={{ width: '100%', height: '100%' }}
      >
        <DeckGLOverlay />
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
    </div>
  );
}
