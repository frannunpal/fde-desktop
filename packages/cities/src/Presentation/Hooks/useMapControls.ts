/**
 * useMapControls — Unified hub for ALL map control logic
 *
 * Centralizes:
 *  - ViewState management (local) ↔ camera sync (Zustand store)
 *  - FlyTo target handler
 *  - ResizeObserver
 *  - Geocoder result callback
 *  - Orbit camera (auto-rotation around target)
 *  - ShadowMapEffect lifecycle
 *  - Mapbox lifecycle handlers (onLoad, onMove)
 *
 * The component no longer needs useOrbitCamera separately — call this hook once.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';

import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';
import type { ViewState } from '../../Shared/Types';
import { ShadowMapEffect } from '../SceneGraph/buildSceneGraphPipeline';

// ============================================================================
// Constants
// ============================================================================

const ORBIT_DEG_PER_SECOND = 8;
// dragstart = left-button drag (pan), rotatestart/pitchstart = right-button drag.
// Using drag-start events (not mousedown) so a plain click still reaches the deck.gl onClick handler.
const USER_INPUT_EVENTS = [
  'dragstart',
  'rotatestart',
  'pitchstart',
  'touchstart',
  'wheel',
  'dblclick',
] as const;

// ============================================================================
// Types
// ============================================================================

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
  /**
   * When provided, enables building deselection onClick — clicking empty space
   * calls selectBuilding(null).
   */
  buildingSelectionEnabled?: boolean;
  /** Callback after map loads — add map-specific layers/effects here */
  onMapReady?: (map: any) => void;
}

export interface UseMapControlsReturn {
  viewState: ViewState;
  setViewState: React.Dispatch<React.SetStateAction<ViewState>>;
  mapLoaded: boolean;
  mapInstance: any;
  mapContainerRef: React.RefObject<HTMLDivElement | null>;
  /** onLoad handler — attaches to <Map onLoad={...} /> */
  onLoad: (e: { target: any }) => void;
  /** onMove handler — attaches to <Map onMove={...} /> */
  onMove: (evt: ViewStateChangeEvent) => void;
  /** onClick handler for deck.gl overlay — handles building deselection */
  onClick: (info: { object?: unknown }) => void;
  /** Stable ShadowMapEffect instance — pass to buildSceneGraphPipeline() */
  shadowEffect: ShadowMapEffect;
  /** Whether the auto-orbit camera is currently active */
  orbitEnabled: boolean;
  /** Toggle auto-orbit camera */
  setOrbitEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  /** Geocoder result handler for mapbox-gl-geocoder */
  handleGeocoderResult: (
    map: any,
  ) => (evt: { result: { geometry: { coordinates: [number, number] } } }) => void;
}

// ============================================================================
// Hook
// ============================================================================

export function useMapControls(options: UseMapControlsOptions): UseMapControlsReturn {
  const {
    defaultCoords,
    initialZoom = 14,
    initialPitch = 45,
    ignoreMapGeneratorCoords = false,
    buildingSelectionEnabled = false,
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
  const setSelectedBuildingId = useCitiesUIStore(s => s.setSelectedBuildingId);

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

  // --- Orbit state ---
  const [orbitEnabled, setOrbitEnabled] = useState(false);

  // --- Stable ShadowMapEffect (lives for the lifetime of this hook) ---
  const shadowEffect = useMemo(() => new ShadowMapEffect({ lightDirection: [0, 0, 1] }), []);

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
      pitch: Math.min(85, Math.max(0, camPitch)),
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  // ==========================================================================
  // Orbit camera — integrated from useOrbitCamera
  // ==========================================================================

  const orbitRafRef = useRef<number | null>(null);
  const orbitLastTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const map = mapInstance as any;
    if (!map || !orbitEnabled || !mapLoaded) return;

    let cancelled = false;

    const disableOrbit = () => {
      if (cancelled) return;
      cancelled = true;
      setOrbitEnabled(false);
    };

    for (const event of USER_INPUT_EVENTS) {
      map.on(event, disableOrbit);
    }

    const tick = (time: number) => {
      if (cancelled) return;
      if (orbitLastTimeRef.current !== null) {
        const dt = (time - orbitLastTimeRef.current) / 1000;
        const currentBearing = map.getBearing() as number;
        map.easeTo({
          bearing: currentBearing + ORBIT_DEG_PER_SECOND * dt,
          duration: 0,
          easing: (t: number) => t,
        });
      }
      orbitLastTimeRef.current = time;
      orbitRafRef.current = requestAnimationFrame(tick);
    };

    const startOrbit = () => {
      if (!cancelled) orbitRafRef.current = requestAnimationFrame(tick);
    };

    // Wait for any in-progress camera animation (e.g. flyTo) to finish before
    // starting the orbit loop. If the map is already idle, moveend fires immediately.
    if (map.isMoving?.()) {
      map.once('moveend', startOrbit);
    } else {
      startOrbit();
    }

    return () => {
      cancelled = true;
      map.off('moveend', startOrbit);
      if (orbitRafRef.current !== null) cancelAnimationFrame(orbitRafRef.current);
      orbitRafRef.current = null;
      orbitLastTimeRef.current = null;
      for (const event of USER_INPUT_EVENTS) {
        map.off(event, disableOrbit);
      }
    };
  }, [mapInstance, orbitEnabled, mapLoaded]);

  // ==========================================================================
  // Handlers
  // ==========================================================================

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

  // --- onMove handler: syncs viewState from Mapbox move events ---
  const onMove = useCallback((evt: ViewStateChangeEvent) => {
    const vs = evt.viewState;
    // Clamp pitch so the camera cannot go below ground level.
    // Mapbox allows up to 85° but does not enforce a minimum when driven programmatically.
    if (vs.pitch < 0 || vs.pitch > 85) {
      setViewState({ ...vs, pitch: Math.min(85, Math.max(0, vs.pitch)) });
    } else {
      setViewState(vs);
    }
  }, []);

  // --- onClick handler: building deselection (when clicking empty space) ---
  // NOTE: This is NOT returned as a click handler for the <Map> component.
  // Instead, DeckGLMap passes it to DeckGLOverlay for deck.gl-level click handling.
  const onClick = useCallback(
    (info: { object?: unknown }) => {
      if (!buildingSelectionEnabled) return;
      const obj = info.object as { properties?: { buildingId?: string } } | undefined;
      if (!obj?.properties?.buildingId) {
        setSelectedBuildingId(null);
      }
    },
    [buildingSelectionEnabled, setSelectedBuildingId],
  );

  return {
    viewState,
    setViewState,
    mapLoaded,
    mapInstance,
    mapContainerRef,
    onLoad,
    onMove,
    onClick,
    shadowEffect,
    orbitEnabled,
    setOrbitEnabled,
    handleGeocoderResult,
  };
}
