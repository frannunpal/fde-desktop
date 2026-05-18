/**
 * useSunMapControls — Map controls for SunStudyApp
 *
 * Simplified version of useMapControls that uses sunStudyStore.
 * No geoCoordinates sync (SunStudy has fixed coordinates).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSunStudyStore } from '../../Infrastructure/Stores/sunStudyStore';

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

export interface UseSunMapControlsOptions {
  defaultCoords: { lat: number; lon: number };
  initialZoom?: number;
  initialPitch?: number;
  onMapReady?: (map: any) => void;
}

export interface UseSunMapControlsReturn {
  viewState: ViewState;
  setViewState: React.Dispatch<React.SetStateAction<ViewState>>;
  mapLoaded: boolean;
  mapInstance: any;
  mapContainerRef: React.RefObject<HTMLDivElement | null>;
  onLoad: (e: { target: any }) => void;
}

// ============================================================================
// Hook
// ============================================================================

export function useSunMapControls(options: UseSunMapControlsOptions): UseSunMapControlsReturn {
  const { defaultCoords, initialZoom = 16, initialPitch = 45, onMapReady } = options;

  // --- Store (cam fields written by hooks or external sliders) ---
  const camLat = useSunStudyStore(s => s.camLat);
  const camLon = useSunStudyStore(s => s.camLon);
  const camZoom = useSunStudyStore(s => s.camZoom);
  const camPitch = useSunStudyStore(s => s.camPitch);
  const camBearing = useSunStudyStore(s => s.camBearing);
  const setCamLat = useSunStudyStore(s => s.setCamLat);
  const setCamLon = useSunStudyStore(s => s.setCamLon);
  const setCamZoom = useSunStudyStore(s => s.setCamZoom);
  const setCamPitch = useSunStudyStore(s => s.setCamPitch);
  const setCamBearing = useSunStudyStore(s => s.setCamBearing);
  const flyToTarget = useSunStudyStore(s => s.flyToTarget);
  const setFlyToTarget = useSunStudyStore(s => s.setFlyToTarget);

  // --- Local state ---
  const [viewState, setViewState] = useState<ViewState>(() => ({
    longitude: defaultCoords.lon,
    latitude: defaultCoords.lat,
    zoom: initialZoom,
    pitch: initialPitch,
    bearing: 0,
  }));
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // --- Bidirectional camera tracking ---
  const lastCameraSource = useRef<'map' | 'store' | null>(null);

  // Map → Store: user moved the map
  useEffect(() => {
    if (lastCameraSource.current === 'store') return;
    lastCameraSource.current = 'map';
    setCamLat(viewState.latitude);
    setCamLon(viewState.longitude);
    setCamZoom(viewState.zoom);
    setCamPitch(viewState.pitch);
    setCamBearing(viewState.bearing);
  }, [viewState]); // eslint-disable-line react-hooks/exhaustive-deps

  // Store → Map: external controls moved the camera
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
      return { ...prev, latitude: camLat, longitude: camLon, zoom: camZoom, pitch: camPitch, bearing: camBearing };
    });
  }, [camLat, camLon, camZoom, camPitch, camBearing, mapInstance]);

  // flyToTarget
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

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setViewState(prev => ({
      ...prev,
      longitude: flyToTarget.longitude,
      latitude: flyToTarget.latitude,
      zoom: flyToTarget.zoom,
      pitch: flyToTarget.pitch,
      bearing: flyToTarget.bearing,
    }));

    setFlyToTarget(null);
  }, [flyToTarget, mapInstance, mapLoaded, setFlyToTarget]);

  // ResizeObserver
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || !mapLoaded) return;
    const observer = new ResizeObserver(() => {
      if (mapInstance) (mapInstance as any).resize?.();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mapLoaded, mapInstance]);

  // onLoad handler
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
  };
}
