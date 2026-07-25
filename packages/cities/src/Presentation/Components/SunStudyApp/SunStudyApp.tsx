/**
 * SunStudyApp — App component for Sun Study
 *
 * Independent app with its own store (sunStudyStore) and hooks.
 * Shows a Mapbox basemap with real-time day/night lighting simulation.
 * Uses React-based map controls (Zoom +/−, Reset North) and floating time controls.
 * Only StatsWidget from deck.gl (passive FPS counter).
 */

import { useEffect, useCallback } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { useSunDayNightCycle } from '../../Hooks/useSunDayNightCycle';
import { useSunMapControls } from '../../Hooks/useSunMapControls';
import { useSunStudyStore } from '../../../Infrastructure/Stores/sunStudyStore';
import { useDeckGlWidgets, MapControls } from '../DeckGLMap/DeckGlControls';
import { GeocoderControl } from '../DeckGLMap/GeocoderControl';
import { DeckGLOverlay } from '../DeckGLMap/DeckGLOverlay';
import '../DeckGLMap/mapboxControls.css';
import { SunStudyTimeControls } from './SunStudyTimeControls';
import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

const SUN_STUDY_COORDS = { lat: 39.456, lon: -0.352 };

export function SunStudyApp() {
  // Activate day/night cycle — writes to sunStudyStore
  useSunDayNightCycle();

  // Only StatsWidget (passive FPS) — interactive widgets don't work with MapboxOverlay
  const widgets = useDeckGlWidgets();

  // === Zustand store (lighting) ===
  const sunAngle = useSunStudyStore(s => s.sunAngle);
  const sunElevation = useSunStudyStore(s => s.sunElevation);
  const ambientIntensity = useSunStudyStore(s => s.ambientIntensity);
  const directionalIntensity = useSunStudyStore(s => s.directionalIntensity);
  const shadowsEnabled = useSunStudyStore(s => s.shadowsEnabled);

  // === Map controls (camera sync) ===
  const { viewState, setViewState, mapLoaded, mapInstance, mapContainerRef, onLoad } =
    useSunMapControls({
      defaultCoords: SUN_STUDY_COORDS,
      initialZoom: 16,
      initialPitch: 45,
    });

  // ==========================================================================
  // Mapbox: Directional + Ambient lights synced with SunCalc
  // ==========================================================================

  useEffect(() => {
    const map = mapInstance;
    if (!map || !mapLoaded) return;

    try {
      const isBelowHorizon = sunElevation < 0;
      const shadowIntensity = sunElevation > 5 ? 0.6 : 0;
      const azimuthDeg = sunAngle;
      const polarDeg = Math.min(90, Math.max(0, 90 - sunElevation));
      const clampedAmbient = Math.min(1, ambientIntensity);
      const clampedDirectional = Math.min(1, directionalIntensity);

      map.setLights([
        {
          id: 'sun-study-ambient',
          type: 'ambient',
          properties: { intensity: isBelowHorizon ? 0.05 : clampedAmbient },
        },
        {
          id: 'sun-study-directional',
          type: 'directional',
          properties: {
            intensity: isBelowHorizon ? 0.05 : clampedDirectional,
            direction: [azimuthDeg, polarDeg],
            'cast-shadows': shadowsEnabled && sunElevation > 5,
            'shadow-intensity': shadowIntensity,
          },
        },
      ]);
    } catch (e) {
      console.warn('[SunStudyApp] setLights failed (may not be supported on this map style):', e);
    }
  }, [
    mapInstance,
    mapLoaded,
    sunAngle,
    sunElevation,
    shadowsEnabled,
    ambientIntensity,
    directionalIntensity,
  ]);

  // ==========================================================================
  // Render
  // ==========================================================================

  const handleMapLoad = useCallback(
    (evt: any) => {
      onLoad(evt);
      // Disable terrain if the style has it (avoids "Couldn't find terrain source" errors)
      const map = evt.target;
      if (map.terrain) {
        try {
          map.setTerrain(null);
        } catch (e) {
          console.warn('[SunStudyApp] Failed to disable terrain:', e);
        }
      }
    },
    [onLoad],
  );

  return (
    <div ref={mapContainerRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Map
        {...viewState}
        onMove={(evt: ViewStateChangeEvent) => setViewState(evt.viewState)}
        mapStyle={MAP_STYLES.cool_custom}
        mapboxAccessToken={MAPBOX_TOKEN}
        onLoad={handleMapLoad}
        style={{ width: '100%', height: '100%' }}
      >
        <DeckGLOverlay widgets={widgets} />
      </Map>

      <GeocoderControl mapInstance={mapInstance} mapLoaded={mapLoaded} />
      {/* React-based map controls (Zoom +/−, Reset North) */}
      <MapControls mapInstance={mapInstance} />

      {/* Floating time controls */}
      <SunStudyTimeControls />
    </div>
  );
}
