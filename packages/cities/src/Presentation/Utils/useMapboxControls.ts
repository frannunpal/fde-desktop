/**
 * useMapboxControls — Mapbox GL JS control setup extending useMapControls
 *
 * Extends the base useMapControls hook by adding native Mapbox controls in onLoad:
 *  - ScaleControl (top-left)
 *  - NavigationControl with compass (top-left)
 *  - GeolocateControl (top-left)
 *  - StatsControl (top-left)
 *  - MapboxGeocoder with flyTo (top-right)
 *  - Tile cache limit bump
 */

import { useCallback } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import '../Components/DeckGLMap/mapboxControls.css';
import MapboxGeocoder from '@mapbox/mapbox-gl-geocoder';
import { StatsControl } from './StatsControl';

import { useMapControls, type UseMapControlsOptions } from './useMapControls';
import { MAP_STYLES } from '../../Shared/Constants/mapStyles';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// ============================================================================
// Types
// ============================================================================

export interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface UseMapboxControlsOptions extends UseMapControlsOptions {
  /** Map style key from MAP_STYLES (default: 'cool_custom') */
  mapStyleKey?: string;
}

// ============================================================================
// Hook
// ============================================================================

export function useMapboxControls(options: UseMapboxControlsOptions) {
  const {
    mapStyleKey = 'cool_custom',
    ...baseOptions
  } = options;

  const base = useMapControls(baseOptions);

  // --- onLoad handler: base first, then add Mapbox controls ---
  const handleMapLoad = useCallback(
    async (e: { target: mapboxgl.Map }) => {
      // Base: set map instance, mark loaded, call onMapReady
      base.onLoad(e);

      const map = e.target;
      const mbgl = await import('mapbox-gl');

      // ScaleControl
      map.addControl(new mbgl.ScaleControl({ unit: 'metric', maxWidth: 160 }), 'top-left');

      // NavigationControl
      map.addControl(
        new mbgl.NavigationControl({ showCompass: true, visualizePitch: true }),
        'top-left',
      );

      // GeolocateControl
      map.addControl(new mbgl.GeolocateControl({}), 'top-left');

      // FPS stats — sits below Geolocate
      map.addControl(new StatsControl(), 'top-left');

      // Geocoder with flyTo
      if (MAPBOX_TOKEN) {
        try {
          const geocoder = new MapboxGeocoder({
            accessToken: MAPBOX_TOKEN,
            mapboxgl: mbgl as unknown as NonNullable<
              ConstructorParameters<typeof MapboxGeocoder>[0]
            >['mapboxgl'],
            flyTo: false,
          });
          geocoder.on('result', base.handleGeocoderResult(map));
          map.addControl(geocoder, 'top-right');
        } catch (_e) {
          // silently ignore invalid token
        }
      }

      // --- Tile cache: 2GB limit (~20,000 tiles @ ~100KB/tile) ---
      (map as any)._setCacheLimits(20000, 200);
    },
    [base.onLoad, base.handleGeocoderResult],
  );

  return {
    ...base,
    onLoad: handleMapLoad,
    mapStyle: MAP_STYLES[mapStyleKey as keyof typeof MAP_STYLES] as string,
  };
}
