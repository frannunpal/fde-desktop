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
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
} from '../../../Infrastructure/Adapters/GeoJsonAdapter';

// Mapbox token from environment
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// Map styles
const MAP_STYLES = {
  openfree: 'https://tiles.openfreemap.org/styles/positron',
  mapbox_standard: 'mapbox://styles/mapbox/standard',
  mapbox_street: 'mapbox://styles/mapbox/streets-v12',
  mapbox_dark: 'mapbox://styles/mapbox/dark-v11',
  mapbox_satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
} as const;

type MapStyleKey = keyof typeof MAP_STYLES;

const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

// ============================================================================
// Types
// ============================================================================

interface BuildingFeatureProperties {
  buildingId: string;
  height: number;
  roofType: string;
  color: string;
  neighbourhoodId: string | null;
  name: string;
  area: number;
}

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function getInitialViewState(geoCoords: { lat: number; lon: number } | null): ViewState {
  const coords = geoCoords ?? DEFAULT_COORDS;
  return { longitude: coords.lon, latitude: coords.lat, zoom: 14, pitch: 45, bearing: 0 };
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

  // Camera state for bidirectional sync
  const camLat = useCitiesStore(s => s.camLat);
  const camLon = useCitiesStore(s => s.camLon);
  const camZoom = useCitiesStore(s => s.camZoom);
  const camPitch = useCitiesStore(s => s.camPitch);
  const camBearing = useCitiesStore(s => s.camBearing);
  const setCamLat = useCitiesStore(s => s.setCamLat);
  const setCamLon = useCitiesStore(s => s.setCamLon);
  const setCamZoom = useCitiesStore(s => s.setCamZoom);
  const setCamPitch = useCitiesStore(s => s.setCamPitch);
  const setCamBearing = useCitiesStore(s => s.setCamBearing);

  // === Local state ===
  const [viewState, setViewState] = useState<ViewState>(() => getInitialViewState(geoCoordinates));
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [tooltip, setTooltip] = useState<BuildingFeatureProperties | null>(null);

  // === Update view when geoCoordinates change (after city gen) ===
  useEffect(() => {
    if (geoCoordinates && mapLoaded) {
      const id = setTimeout(
        () =>
          setViewState({
            longitude: geoCoordinates.lon,
            latitude: geoCoordinates.lat,
            zoom: 14,
            pitch: 45,
            bearing: 0,
          }),
        0,
      );
      return () => clearTimeout(id);
    }
  }, [geoCoordinates, mapLoaded]);

  // === Bidirectional camera sync: Map → Store ===
  // When user moves the map, update the store
  const lastCameraChange = useRef<'map' | 'store' | null>(null);

  useEffect(() => {
    if (lastCameraChange.current === 'store') {
      lastCameraChange.current = null;
      return;
    }
    lastCameraChange.current = 'map';
    setCamLat(viewState.latitude);
    setCamLon(viewState.longitude);
    setCamZoom(viewState.zoom);
    setCamPitch(viewState.pitch);
    setCamBearing(viewState.bearing);
  }, [viewState, mapLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // === Bidirectional camera sync: Store → Map ===
  // When Theatre sliders change, move the map
  useEffect(() => {
    if (lastCameraChange.current === 'map') {
      lastCameraChange.current = null;
      return;
    }
    lastCameraChange.current = 'store';
    setViewState(prev => {
      const same =
        prev.latitude === camLat &&
        prev.longitude === camLon &&
        prev.zoom === camZoom &&
        prev.pitch === camPitch &&
        prev.bearing === camBearing;
      if (same) return prev;
      return {
        ...prev,
        latitude: camLat,
        longitude: camLon,
        zoom: camZoom,
        pitch: camPitch,
        bearing: camBearing,
      };
    });
  }, [camLat, camLon, camZoom, camPitch, camBearing]);

  // === Compute center for data projection ===
  const center = useMemo(() => geoCoordinates ?? DEFAULT_COORDS, [geoCoordinates]);

  // === Convert data to GeoJSON ===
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
  // Mapbox: Fog + Lights synchronized with SunCalc
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    // --- Fog (clamped to Mapbox limits: range max 20) ---
    try {
      const fogRangeStart = Math.min(fogNear / 100, 20);
      const fogRangeEnd = Math.min(fogFar / 100, 20);
      const range: [number, number] = [
        Math.min(fogRangeStart, fogRangeEnd - 1),
        Math.max(fogRangeStart + 1, fogRangeEnd),
      ].map(v => Math.max(0, Math.min(v, 20))) as [number, number];

      map.setFog({
        range,
        color: fogColor,
        'horizon-blend': Math.min(fogDensity * 50, 0.5),
      });
    } catch (_e) {
      console.warn('[DeckGLMap] setFog not available:', e);
    }

    // --- Mapbox setLights() synchronized with SunCalc ---
    try {
      const isNight = sunElevation < 5;
      const shadowIntensity = isNight ? 0 : 0.6;
      const azimuthDeg = sunAngle;
      const polarDeg = Math.min(90, Math.max(0, 90 - sunElevation)); // Clamp to [0, 90]

      map.setLights([
        {
          id: 'mapbox-ambient',
          type: 'ambient',
          properties: { intensity: isNight ? 0.05 : ambientIntensity },
        },
        {
          id: 'mapbox-directional',
          type: 'directional',
          properties: {
            intensity: isNight ? 0.15 : directionalIntensity,
            direction: [azimuthDeg, polarDeg],
            'cast-shadows': enableShadows && sunElevation > 5,
            'shadow-intensity': shadowIntensity,
          },
        },
      ]);
    } catch (_e) {
      // OpenFreeMap doesn't support setLights
    }
  }, [
    fogDensity,
    fogNear,
    fogFar,
    fogColor,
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

    // --- Helper: add or update a GeoJSON source ---
    function ensureSource(id: string, data: GeoJSON.FeatureCollection) {
      if (!m.getSource(id)) {
        m.addSource(id, { type: 'geojson', data });
      } else {
        (m.getSource(id) as mapboxgl.GeoJSONSource).setData(data);
      }
    }

    // --- Helper: add a layer if it doesn't exist ---
    function ensureLayer(layer: mapboxgl.AnyLayer) {
      if (!m.getLayer(layer.id)) {
        m.addLayer(layer);
      }
    }

    // --- Sea / ground plane (bottom layer) ---
    if (geoJsonData.seaPolygon) {
      ensureSource('sea', geoJsonData.seaPolygon);
      ensureLayer({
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
      ensureSource('parks', geoJsonData.parks);
      ensureLayer({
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
      ensureSource('river', geoJsonData.river);
      ensureLayer({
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
      ensureSource('roads', geoJsonData.roads);
      ensureLayer({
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
      ensureSource('buildings', geoJsonData.buildings);
      ensureLayer({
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
          setTooltip({
            buildingId: props.buildingId ?? 'Unknown',
            height: props.height ?? 0,
            roofType: props.roofType ?? 'N/A',
            color: props.color ?? '#ccc',
            neighbourhoodId: props.neighbourhoodId ?? null,
            name: props.name ?? '',
            area: props.area ?? 0,
          });
        }
      }
    };

    m.on('click', 'buildings-3d', handleClick);
    m.on('mouseenter', 'buildings-3d', () => {
      m.getCanvas().style.cursor = 'pointer';
    });
    m.on('mouseleave', 'buildings-3d', () => {
      m.getCanvas().style.cursor = '';
    });

    return () => {
      m.off('click', 'buildings-3d', handleClick);
    };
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
  // Render
  // ==========================================================================

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Map
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        mapStyle={MAP_STYLES[mapStyle as MapStyleKey] as string}
        mapboxAccessToken={MAPBOX_TOKEN}
        interactiveLayerIds={['buildings-3d']}
        onLoad={e => {
          console.log('[DeckGLMap] Map style loaded');
          setMapInstance((e as any).target);
          setMapLoaded(true);
        }}
        style={{ width: '100%', height: '100%' }}
      />

      {/* Close fog CSS overlay — compensates Mapbox fog not affecting close objects */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 8,
          pointerEvents: 'none',
          background: `radial-gradient(ellipse at 50% 50%, transparent 30%, ${fogColor} ${80 + fogDensity * 5000}%)`,
          opacity: Math.min(fogDensity * 500, 0.6),
        }}
      />

      {/* Loading indicator */}
      {!mapLoaded && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#fff',
            fontFamily: 'sans-serif',
          }}
        >
          Loading map...
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(30, 30, 40, 0.9)',
            color: '#fff',
            padding: '8px 12px',
            borderRadius: 4,
            fontSize: 12,
            fontFamily: 'sans-serif',
            pointerEvents: 'none',
            zIndex: 1000,
          }}
        >
          <strong>{tooltip.buildingId}</strong>
          <br />
          Height: {tooltip.height.toFixed(1)}m | Roof: {tooltip.roofType}
        </div>
      )}

      {/* Status overlay */}
      {generationStatus === 'generating' && (
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            background: 'rgba(30, 30, 40, 0.85)',
            color: '#fff',
            padding: '12px 16px',
            borderRadius: 8,
            fontSize: 13,
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ marginBottom: 4 }}>
            {generationPhase}: {(generationProgress * 100).toFixed(0)}%
          </div>
          <div
            style={{
              width: 150,
              height: 4,
              background: '#444',
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${generationProgress * 100}%`,
                height: '100%',
                background: '#4CAF50',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Seed indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          right: 10,
          background: 'rgba(30, 30, 40, 0.7)',
          color: '#aaa',
          padding: '4px 8px',
          borderRadius: 4,
          fontSize: 11,
          fontFamily: 'monospace',
        }}
      >
        seed: {seed}
      </div>
    </div>
  );
}
