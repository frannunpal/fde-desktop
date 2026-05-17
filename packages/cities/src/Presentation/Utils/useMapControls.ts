/**
 * useMapControls — base hook for Mapbox camera sync + lifecycle
 *
 * Shared logic extracted from useMapboxControls:
 *  - ViewState management (local) ↔ camera sync (Zustand store)
 *  - ResizeObserver
 *  - FlyTo target handler
 *  - Geocoder result callback (no concrete geocoder — just the callback)
 *  - mapContainerRef, mapInstance, mapLoaded, viewState, setViewState
 *  - onLoad handler that sets map instance + calls onMapReady
 *
 * This base hook does NOT add any map controls.
 * Use useMapboxControls (Mapbox IControls) or useDeckGlMapControls (deck.gl widgets).
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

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

export interface UseMapControlsOptions {
  /** Default coordinates when geoCoordinates are null */
  defaultCoords: { lat: number; lon: number };
  /** Initial zoom (default: 14) */
  initialZoom?: number;
  /** Initial pitch (default: 45) */
  initialPitch?: number;
  /**
   * When true, geoCoordinates from the store are ignored and defaultCoords is always used.
   * Useful for maps (like SunStudyMap) that have a fixed independent location.
   * Default: false
   */
  ignoreMapGeneratorCoords?: boolean;
  /** Callback after map loads — add map-specific layers/effects here */
  onMapReady?: (map: any) => void;
}

// ============================================================================
// Hook
// ============================================================================

export function useMapControls(options: UseMapControlsOptions) {
  const {
    defaultCoords,
    initialZoom = 14,
    initialPitch = 45,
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
  const [mapInstance, setMapInstance] = useState<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // --- Bidirectional camera tracking ---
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

    const map = mapInstance as any;
    if (!map) return;

    map.jumpTo?.({
      center: [camLon, camLat],
      zoom: camZoom,
      pitch: camPitch,
      bearing: camBearing,
    });

    // Also update local viewState for consistency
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

    lastCameraSource.current = 'map';
    (mapInstance as any).flyTo?.({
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
      (mapInstance as any)?.flyTo?.({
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
      if (mapInstance) (mapInstance as any).resize?.();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mapLoaded, mapInstance]);

  // --- Geocoder result handler (stable, created once) ---
  const handleGeocoderResult = useCallback(
    (map: any) => (evt: { result: { geometry: { coordinates: [number, number] } } }) => {
      const [lng, lat] = evt.result.geometry.coordinates;
      map.flyTo?.({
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

  // --- onLoad handler: sets map instance, calls onMapReady ---
  const onLoad = useCallback(
    (e: { target: any }) => {
      const map = e.target;
      setMapInstance(map);
      setMapLoaded(true);
      onMapReady?.(map);
    },
    [onMapReady],
  );

  return {
    viewState,
    setViewState,
    mapLoaded,
    mapInstance,
    mapContainerRef,
    onLoad,
    handleGeocoderResult,
  };
}
