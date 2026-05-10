/**
 * SunStudyMap — Lightweight Mapbox GL map with day/night + shadows only
 *
 * NO procedural layers (buildings, roads, parks, water).
 * Only: Mapbox basemap + fog + directional/ambient lights synced to sun position.
 * Uses the same Zustand store as DeckGLMap for lighting and camera state.
 *
 * Shared setup (camera sync, controls, geocoder flyTo) extracted to useMapboxControls.
 */

import { useEffect } from 'react';
import { Map } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import { useShallow } from 'zustand/react/shallow';
import { MAP_STYLES } from '../../../Shared/Constants/mapStyles';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import { useMapboxControls } from '../../Utils/useMapboxControls';
import { DeckGLOverlay } from './DeckGLOverlay';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// Sun Study view uses a fixed location (Valencia)
// independent of procedural map generation
const SUN_STUDY_COORDS = { lat: 39.456, lon: -0.352 };

export function SunStudyMap() {
  // Activate day/night cycle — writes sunAngle/sunElevation to store
  useDayNightCycle();

  // === Zustand store (sun/lighting) ===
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

  // === Shared map controls (camera sync + all UI controls) ===
  const { viewState, setViewState, mapLoaded, mapInstance, mapContainerRef, onLoad } =
    useMapboxControls({
      defaultCoords: SUN_STUDY_COORDS,
      initialZoom: 16,
      initialPitch: 45,
      mapStyleKey: 'cool_custom',
      ignoreMapGeneratorCoords: true, // SunStudyMap has a fixed independent location
    });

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
        onLoad={onLoad}
        style={{ width: '100%', height: '100%' }}
      >
        <DeckGLOverlay />
      </Map>
    </div>
  );
}
