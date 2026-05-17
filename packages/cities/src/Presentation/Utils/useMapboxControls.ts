/**
 * useMapboxControls — shared Mapbox control setup + bidirectional camera sync
 *
 * Encapsulates everything that DeckGLMap and SunStudyMap have in common:
 *  - viewState management (local) ↔ camera sync (Zustand store)
 *  - ResizeObserver
 *  - Imperative Mapbox controls (Nav, GPS, Scale, Attribution, Geocoder with flyTo)
 *  - Geocoder result → 4s flyTo animation
 *
 * Each map still owns:
 *  - Fog + setLights effects (different IDs/config per map)
 *  - GeoJSON layers (DeckGLMap only)
 *  - Generation overlay (DeckGLMap only)
 *  - Tooltip/hover (DeckGLMap only)
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';
import '../Components/DeckGLMap/mapboxControls.css';
import MapboxGeocoder from '@mapbox/mapbox-gl-geocoder';
import { StatsControl } from './StatsControl';

import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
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

export interface UseMapboxControlsOptions {
  /** Default coordinates when geoCoordinates are null */
  defaultCoords: { lat: number; lon: number };
  /** Initial zoom (default: 14) */
  initialZoom?: number;
  /** Initial pitch (default: 45) */
  initialPitch?: number;
  /** Map style key from MAP_STYLES (default: 'cool_custom') */
  mapStyleKey?: string;
  /**
   * When true, geoCoordinates from the store are ignored and defaultCoords is always used.
   * Useful for maps (like SunStudyMap) that have a fixed independent location.
   * Default: false
   */
  ignoreMapGeneratorCoords?: boolean;
  /** Callback after map loads and controls are added — add map-specific layers here */
  onMapReady?: (map: mapboxgl.Map) => void;
}

// ============================================================================
// Hook
// ============================================================================

export function useMapboxControls(options: UseMapboxControlsOptions) {
  const {
    defaultCoords,
    initialZoom = 14,
    initialPitch = 45,
    mapStyleKey = 'cool_custom',
    ignoreMapGeneratorCoords = false,
    onMapReady,
  } = options;

  // --- Store (read) ---
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const camLat = useCitiesStore(s => s.camLat);
  const camLon = useCitiesStore(s => s.camLon);
  const camZoom = useCitiesStore(s => s.camZoom);
  const camPitch = useCitiesStore(s => s.camPitch);
  const camBearing = useCitiesStore(s => s.camBearing);

  // --- Store (write) ---
  const setCamLat = useCitiesStore(s => s.setCamLat);
  const setCamLon = useCitiesStore(s => s.setCamLon);
  const setCamZoom = useCitiesStore(s => s.setCamZoom);
  const setCamPitch = useCitiesStore(s => s.setCamPitch);
  const setCamBearing = useCitiesStore(s => s.setCamBearing);
  const flyToTarget = useCitiesStore(s => s.flyToTarget);
  const setFlyToTarget = useCitiesStore(s => s.setFlyToTarget);

  // --- Local state ---
  const [viewState, setViewState] = useState<ViewState>(() => {
    const coords = ignoreMapGeneratorCoords ? defaultCoords : (geoCoordinates ?? defaultCoords);
    return {
      longitude: coords.lon,
      latitude: coords.lat,
      zoom: initialZoom,
      pitch: initialPitch,
      bearing: 0,
    };
  });
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // --- Bidirectional camera tracking ---
  // Uses a single ref with a discriminated union to avoid concurrent conflicting updates.
  //  'map'    = camera changed via Map (react-map-gl onMove)
  //  'store'  = camera changed via Zustand store (Theatre sliders)
  //  null     = no conflict
  const lastCameraSource = useRef<'map' | 'store' | null>(null);

  // --- Map → Store: user moved the map ---
  useEffect(() => {
    if (lastCameraSource.current === 'store') return;
    lastCameraSource.current = 'map';
    setCamLat(viewState.latitude);
    setCamLon(viewState.longitude);
    setCamZoom(viewState.zoom);
    setCamPitch(viewState.pitch);
    setCamBearing(viewState.bearing);
    // lastCameraSource ref prevents feedback loop — only lat/lng/zoom/pitch/bearing matter.
    // The ref-controlled guard ensures correctness without listing every setter in deps.
  }, [viewState]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Store → Map: Theatre sliders moved the camera ---
  useEffect(() => {
    if (lastCameraSource.current === 'map') return;
    lastCameraSource.current = 'store';

    const map = mapInstance;
    if (!map) return;

    map.jumpTo({
      center: [camLon, camLat],
      zoom: camZoom,
      pitch: camPitch,
      bearing: camBearing,
    });

    // Also update local viewState for initialViewState consistency
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViewState(prev => {
      if (
        prev.latitude === camLat &&
        prev.longitude === camLon &&
        prev.zoom === camZoom &&
        prev.pitch === camPitch &&
        prev.bearing === camBearing
      ) {
        return prev;
      }
      return {
        ...prev,
        latitude: camLat,
        longitude: camLon,
        zoom: camZoom,
        pitch: camPitch,
        bearing: camBearing,
      };
    });
  }, [camLat, camLon, camZoom, camPitch, camBearing, mapInstance]);

  // --- flyToTarget: animated camera flyTo ---
  useEffect(() => {
    if (!flyToTarget || !mapInstance || !mapLoaded) return;

    // Mark as 'map' so subsequent onMove events propagate to the store
    // (rather than being blocked by the 'store' guard)
    lastCameraSource.current = 'map';
    mapInstance.flyTo({
      center: [flyToTarget.longitude, flyToTarget.latitude],
      zoom: flyToTarget.zoom,
      pitch: flyToTarget.pitch,
      bearing: flyToTarget.bearing,
      duration: 2000,
    });

    // Sync local viewState immediately so the static map is at the right position
    setViewState(prev => ({
      ...prev,
      longitude: flyToTarget.longitude,
      latitude: flyToTarget.latitude,
      zoom: flyToTarget.zoom,
      pitch: flyToTarget.pitch,
      bearing: flyToTarget.bearing,
    }));

    // Do NOT call setCamLat/Lon here — let the flyTo's onMove events sync back
    // naturally (lastCameraSource = 'map' allows propagation).
    // Clear the request so it doesn't re-trigger
    setFlyToTarget(null);
  }, [flyToTarget, mapInstance, mapLoaded, setFlyToTarget, setViewState]);

  // --- geoCoordinates change: fly to generated city (only if not ignored) ---
  useEffect(() => {
    if (!geoCoordinates || !mapLoaded || ignoreMapGeneratorCoords) return;
    const id = setTimeout(() => {
      setViewState({
        longitude: geoCoordinates.lon,
        latitude: geoCoordinates.lat,
        zoom: initialZoom,
        pitch: initialPitch,
        bearing: 0,
      });
      mapInstance?.flyTo({
        center: [geoCoordinates.lon, geoCoordinates.lat],
        zoom: initialZoom,
        pitch: initialPitch,
        bearing: 0,
        duration: 2000,
      });
    }, 0);
    return () => clearTimeout(id);
  }, [geoCoordinates, ignoreMapGeneratorCoords, initialPitch, initialZoom, mapLoaded, mapInstance]);

  // --- ResizeObserver ---
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !mapLoaded) return;
    const observer = new ResizeObserver(() => {
      if (mapInstance) mapInstance.resize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mapLoaded, mapInstance]);

  // --- Geocoder result handler (stable, created once) ---
  const handleGeocoderResult = useCallback(
    (map: mapboxgl.Map) => (evt: { result: { geometry: { coordinates: [number, number] } } }) => {
      const [lng, lat] = evt.result.geometry.coordinates;
      map.flyTo({
        center: [lng, lat],
        zoom: initialZoom,
        pitch: initialPitch,
        bearing: 0,
        duration: 4000,
        essential: true,
      });
    },
    [initialZoom, initialPitch],
  );

  // --- onLoad handler: adds all controls, then calls onMapReady ---
  const handleMapLoad = useCallback(
    async (e: { target: mapboxgl.Map }) => {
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

      // FPS stats — sits below Geolocate in the native control panel
      map.addControl(new StatsControl(), 'top-left');

      // Geocoder with 4s flyTo
      if (MAPBOX_TOKEN) {
        try {
          const geocoder = new MapboxGeocoder({
            accessToken: MAPBOX_TOKEN,
            mapboxgl: mbgl as unknown as NonNullable<
              ConstructorParameters<typeof MapboxGeocoder>[0]
            >['mapboxgl'],
            flyTo: false,
          });
          geocoder.on('result', handleGeocoderResult(map));
          map.addControl(geocoder, 'top-right');
        } catch (_e) {
          // silently ignore invalid token
        }
      }

      // --- Tile cache: 2GB limit (~20,000 tiles @ ~100KB/tile) ---
      // Cache is global (shared across all Map instances via Cache API),
      // but calling this once is enough to bump the default 500-tile limit.
      // checkThreshold: 200 — purge check runs every 200 tile adds instead of default 50

      (map as any)._setCacheLimits(20000, 200);

      setMapInstance(map);
      setMapLoaded(true);

      // Let the map add its specific layers/effects
      onMapReady?.(map);
    },
    [handleGeocoderResult, onMapReady],
  );

  return {
    viewState,
    setViewState,
    mapLoaded,
    mapInstance,
    mapContainerRef,
    mapStyle: MAP_STYLES[mapStyleKey as keyof typeof MAP_STYLES] as string,
    onLoad: handleMapLoad,
  };
}
