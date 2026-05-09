/**
 * SunStudyMap — Lightweight Mapbox GL map with day/night + shadows only
 *
 * NO procedural layers (buildings, roads, parks, water).
 * Only: Mapbox basemap + fog + directional/ambient lights synced to sun position.
 * Uses the same Zustand store as DeckGLMap for lighting and camera state.
 */

import { useEffect, useRef, useState } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { useShallow } from 'zustand/react/shallow';
import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';

// Mapbox token from environment
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// Sun Study view uses a fixed location ( Valencia)
// independent of procedural map generation
const SUN_STUDY_COORDS = { lat: 39.456, lon: -0.352 };

// ============================================================================
// Types
// ============================================================================

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function getInitialViewState(): ViewState {
  return {
    longitude: SUN_STUDY_COORDS.lon,
    latitude: SUN_STUDY_COORDS.lat,
    zoom: 16,
    pitch: 45,
    bearing: 0,
  };
}

// ============================================================================
// Component
// ============================================================================

export function SunStudyMap() {
  // Activate day/night cycle — writes sunAngle/sunElevation to store
  useDayNightCycle();

  // === Zustand store ===
  const { sunAngle, sunElevation, enableShadows, ambientIntensity, directionalIntensity } =
    useCitiesStore(
      useShallow(s => ({
        sunAngle: s.sunAngle,
        sunElevation: s.sunElevation,
        enableShadows: s.enableShadows,
        ambientIntensity: s.ambientIntensity,
        directionalIntensity: s.directionalIntensity,
      })),
    );

  const {
    camLat,
    camLon,
    camZoom,
    camPitch,
    camBearing,
    setCamLat,
    setCamLon,
    setCamZoom,
    setCamPitch,
    setCamBearing,
  } = useCitiesStore(
    useShallow(s => ({
      camLat: s.camLat,
      camLon: s.camLon,
      camZoom: s.camZoom,
      camPitch: s.camPitch,
      camBearing: s.camBearing,
      setCamLat: s.setCamLat,
      setCamLon: s.setCamLon,
      setCamZoom: s.setCamZoom,
      setCamPitch: s.setCamPitch,
      setCamBearing: s.setCamBearing,
    })),
  );

  // === Local state ===
  const [viewState, setViewState] = useState<ViewState>(() => getInitialViewState());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // === ResizeObserver: keep Mapbox viewport in sync with container size ===
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !mapLoaded) return;

    const observer = new ResizeObserver(() => {
      if (mapInstance) {
        mapInstance.resize();
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mapLoaded, mapInstance]);

  // === Bidirectional camera sync: Map → Store ===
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

  // ==========================================================================
  // Mapbox: Directional + Ambient lights synced with SunCalc
  // No fog — this view focuses on pure day/night + shadows
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    try {
      const isNight = sunElevation < 5;
      const shadowIntensity = isNight ? 0 : 0.6;
      const azimuthDeg = sunAngle;
      const polarDeg = Math.min(90, Math.max(0, 90 - sunElevation));

      map.setLights([
        {
          id: 'sun-study-ambient',
          type: 'ambient',
          properties: { intensity: isNight ? 0.05 : ambientIntensity },
        },
        {
          id: 'sun-study-directional',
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
      // setLights not supported on OpenFreeMap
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
  // Render
  // ==========================================================================

  return (
    <div ref={mapContainerRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Map
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        mapStyle={MAP_STYLES.cool_custom}
        mapboxAccessToken={MAPBOX_TOKEN}
        onLoad={e => {
          console.log('[SunStudyMap] Map style loaded');
          setMapInstance((e as any).target);
          setMapLoaded(true);
        }}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
