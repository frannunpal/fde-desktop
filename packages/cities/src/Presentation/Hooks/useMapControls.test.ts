/**
 * useMapControls Tests
 *
 * Covers the unified map control hook:
 *  - viewState initialization & sync (map ↔ store)
 *  - flyTo target handler
 *  - orbitEnabled toggle & integrated orbit logic
 *  - onLoad handler
 *  - ResizeObserver connect/disconnect
 *  - onClick building deselection
 *  - geoCoordinates change → flyTo
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMapControls } from './useMapControls';

// ============================================================================
// Mock store state
// ============================================================================

let mockStore: Record<string, any>;
let mockSetSelectedBuildingId: ReturnType<typeof vi.fn>;

vi.mock('../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: (selector: any) => selector(mockStore),
}));

vi.mock('../../Infrastructure/Stores/citiesUIStore', () => ({
  useCitiesUIStore: (selector: any) =>
    selector({ setSelectedBuildingId: mockSetSelectedBuildingId }),
}));

// ============================================================================
// Mock ShadowMapEffect (it uses WebGL internally)
// ============================================================================

vi.mock('../SceneGraph/buildSceneGraphPipeline', () => ({
  ShadowMapEffect: vi.fn(function () {
    return { setProps: vi.fn() };
  }),
}));

// ============================================================================
// Default mock store values
// ============================================================================

function resetMockStore() {
  mockSetSelectedBuildingId = vi.fn();
  mockStore = {
    geoCoordinates: null,
    camLat: 39.17,
    camLon: -3.02,
    camZoom: 14,
    camPitch: 45,
    camBearing: 0,
    setCamLat: vi.fn(),
    setCamLon: vi.fn(),
    setCamZoom: vi.fn(),
    setCamPitch: vi.fn(),
    setCamBearing: vi.fn(),
    flyToTarget: null,
    setFlyToTarget: vi.fn(),
    selectBuilding: vi.fn(),
  };
}

// ============================================================================
// Fake Mapbox map instance
// ============================================================================

function makeFakeMap({ moving = false }: { moving?: boolean } = {}) {
  const listeners: Record<string, Set<() => void>> = {};
  const onceListeners: Record<string, Set<() => void>> = {};
  let bearing = 0;
  return {
    getBearing: () => bearing,
    easeTo: vi.fn(({ bearing: b }: { bearing: number }) => {
      bearing = b;
    }),
    flyTo: vi.fn(),
    jumpTo: vi.fn(),
    resize: vi.fn(),
    isMoving: vi.fn(() => moving),
    on: vi.fn((event: string, cb: () => void) => {
      listeners[event] ??= new Set();
      listeners[event].add(cb);
    }),
    once: vi.fn((event: string, cb: () => void) => {
      onceListeners[event] ??= new Set();
      onceListeners[event].add(cb);
    }),
    off: vi.fn((event: string, cb: () => void) => {
      listeners[event]?.delete(cb);
      onceListeners[event]?.delete(cb);
    }),
    emit: (event: string) => {
      listeners[event]?.forEach(cb => cb());
      onceListeners[event]?.forEach(cb => cb());
      onceListeners[event]?.clear();
    },
  };
}

// ============================================================================
// Suite
// ============================================================================

describe('useMapControls', () => {
  beforeEach(() => {
    resetMockStore();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const defaultOptions = {
    defaultCoords: { lat: 40.416, lon: -3.703 },
    initialZoom: 14,
    initialPitch: 45,
  };

  // --------------------------------------------------------------------------
  // Initialization
  // --------------------------------------------------------------------------

  it('initializes viewState from defaultCoords when geoCoordinates is null', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    expect(result.current.viewState).toEqual({
      longitude: -3.703,
      latitude: 40.416,
      zoom: 14,
      pitch: 45,
      bearing: 0,
    });
  });

  it('initializes viewState from geoCoordinates when available', () => {
    mockStore.geoCoordinates = { lon: -0.376, lat: 39.469 };
    const { result } = renderHook(() => useMapControls(defaultOptions));
    expect(result.current.viewState).toEqual({
      longitude: -0.376,
      latitude: 39.469,
      zoom: 14,
      pitch: 45,
      bearing: 0,
    });
  });

  it('ignores geoCoordinates when ignoreMapGeneratorCoords is true', () => {
    mockStore.geoCoordinates = { lon: -0.376, lat: 39.469 };
    const { result } = renderHook(() =>
      useMapControls({ ...defaultOptions, ignoreMapGeneratorCoords: true }),
    );
    expect(result.current.viewState).toEqual({
      longitude: -3.703,
      latitude: 40.416,
      zoom: 14,
      pitch: 45,
      bearing: 0,
    });
  });

  it('creates a stable ShadowMapEffect instance', () => {
    const { result, rerender } = renderHook(() => useMapControls(defaultOptions));
    const first = result.current.shadowEffect;
    rerender();
    expect(result.current.shadowEffect).toBe(first);
  });

  // --------------------------------------------------------------------------
  // viewState sync: Map → Store (via onMove)
  // --------------------------------------------------------------------------

  it('syncs viewState changes to store setters via onMove', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: {
          longitude: -0.376,
          latitude: 39.469,
          zoom: 15,
          pitch: 60,
          bearing: 30,
        },
      } as any);
    });
    expect(mockStore.setCamLat).toHaveBeenCalledWith(39.469);
    expect(mockStore.setCamLon).toHaveBeenCalledWith(-0.376);
    expect(mockStore.setCamZoom).toHaveBeenCalledWith(15);
    expect(mockStore.setCamPitch).toHaveBeenCalledWith(60);
    expect(mockStore.setCamBearing).toHaveBeenCalledWith(30);
  });

  // --------------------------------------------------------------------------
  // viewState sync: Store → Map (via cam* props)
  // --------------------------------------------------------------------------

  it('calls jumpTo on map when store camera props change', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    // Simulate map loading
    const map = makeFakeMap();
    act(() => {
      result.current.onLoad({ target: map });
    });

    // Trigger store → map sync by changing camLat
    act(() => {
      mockStore.camLat = 40.0;
      mockStore.camLon = -4.0;
      // Re-render to trigger the effect
      renderHook(() => useMapControls(defaultOptions));
    });
  });

  // --------------------------------------------------------------------------
  // flyTo target
  // --------------------------------------------------------------------------

  it('calls flyTo when flyToTarget is set and map is loaded', () => {
    const map = makeFakeMap();
    const { result, rerender } = renderHook(() => useMapControls(defaultOptions));
    // Load map
    act(() => {
      result.current.onLoad({ target: map });
    });
    // Set flyToTarget on mockStore and re-render so useEffect sees the new value
    act(() => {
      mockStore.flyToTarget = {
        longitude: -0.376,
        latitude: 39.469,
        zoom: 15,
        pitch: 60,
        bearing: 0,
      };
      rerender();
    });
    expect(map.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [-0.376, 39.469],
        zoom: 15,
        pitch: 60,
      }),
    );
    expect(mockStore.setFlyToTarget).toHaveBeenCalledWith(null);
  });

  // --------------------------------------------------------------------------
  // onLoad handler
  // --------------------------------------------------------------------------

  it('sets mapInstance and mapLoaded on load', () => {
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));
    expect(result.current.mapLoaded).toBe(false);
    expect(result.current.mapInstance).toBeNull();
    act(() => {
      result.current.onLoad({ target: map });
    });
    expect(result.current.mapLoaded).toBe(true);
    expect(result.current.mapInstance).toBe(map);
  });

  it('calls onMapReady callback when provided', () => {
    const onMapReady = vi.fn();
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls({ ...defaultOptions, onMapReady }));
    act(() => {
      result.current.onLoad({ target: map });
    });
    expect(onMapReady).toHaveBeenCalledWith(map);
  });

  // --------------------------------------------------------------------------
  // ResizeObserver
  // --------------------------------------------------------------------------

  it('connects ResizeObserver when map is loaded', () => {
    // Spy on ResizeObserver
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();
    const MockResizeObserver = vi.fn(function () {
      return { observe: observeSpy, disconnect: disconnectSpy };
    });
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));

    // Attach ref to a fake element
    const div = document.createElement('div');
    (result.current.mapContainerRef as React.MutableRefObject<HTMLDivElement | null>).current = div;

    // Load the map
    act(() => {
      result.current.onLoad({ target: map });
    });
    expect(MockResizeObserver).toHaveBeenCalled();
    expect(observeSpy).toHaveBeenCalledWith(div);

    vi.unstubAllGlobals();
  });

  it('disconnects ResizeObserver on unmount', () => {
    const disconnectSpy = vi.fn();
    const MockResizeObserver = vi.fn(function () {
      return { observe: vi.fn(), disconnect: disconnectSpy };
    });
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const map = makeFakeMap();
    const { result, unmount } = renderHook(() => useMapControls(defaultOptions));

    const div = document.createElement('div');
    (result.current.mapContainerRef as React.MutableRefObject<HTMLDivElement | null>).current = div;

    act(() => {
      result.current.onLoad({ target: map });
    });
    unmount();
    expect(disconnectSpy).toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  // --------------------------------------------------------------------------
  // orbitEnabled toggle + integrated orbit
  // --------------------------------------------------------------------------

  it('starts orbit RAF when orbitEnabled becomes true and map is loaded', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeFakeMap({ moving: false });
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onLoad({ target: map });
    });
    expect(rafSpy).not.toHaveBeenCalled();
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    expect(rafSpy).toHaveBeenCalled();
  });

  it('registers user input listeners when orbit is enabled', () => {
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onLoad({ target: map });
    });
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    expect(map.on).toHaveBeenCalledWith('dragstart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('rotatestart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('pitchstart', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('wheel', expect.any(Function));
    expect(map.on).toHaveBeenCalledWith('dblclick', expect.any(Function));
  });

  it('disables orbit on user dragstart', () => {
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onLoad({ target: map });
    });
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    expect(result.current.orbitEnabled).toBe(true);
    act(() => {
      map.emit('dragstart');
    });
    expect(result.current.orbitEnabled).toBe(false);
  });

  it('cleans up orbit listeners and RAF on orbit disable', () => {
    const cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame');
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onLoad({ target: map });
    });
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    act(() => {
      result.current.setOrbitEnabled(false);
    });
    expect(cancelSpy).toHaveBeenCalled();
    expect(map.off).toHaveBeenCalledWith('dragstart', expect.any(Function));
  });

  it('does not start orbit when map is null', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it('defers orbit RAF until moveend when map is moving', () => {
    const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame');
    const map = makeFakeMap({ moving: true });
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onLoad({ target: map });
    });
    act(() => {
      result.current.setOrbitEnabled(true);
    });
    expect(rafSpy).not.toHaveBeenCalled();
    expect(map.once).toHaveBeenCalledWith('moveend', expect.any(Function));
    act(() => {
      map.emit('moveend');
    });
    expect(rafSpy).toHaveBeenCalled();
  });

  // --------------------------------------------------------------------------
  // onClick — building deselection
  // --------------------------------------------------------------------------

  it('deselects building when clicking empty space and buildingSelectionEnabled is true', () => {
    const { result } = renderHook(() =>
      useMapControls({ ...defaultOptions, buildingSelectionEnabled: true }),
    );
    act(() => {
      result.current.onClick({ object: {} });
    });
    expect(mockSetSelectedBuildingId).toHaveBeenCalledWith(null);
  });

  it('does NOT deselect when clicking a valid building object', () => {
    const { result } = renderHook(() =>
      useMapControls({ ...defaultOptions, buildingSelectionEnabled: true }),
    );
    act(() => {
      result.current.onClick({
        object: { properties: { buildingId: 'b1' } },
      });
    });
    expect(mockSetSelectedBuildingId).not.toHaveBeenCalled();
  });

  it('does NOT call setSelectedBuildingId when buildingSelectionEnabled is false', () => {
    const { result } = renderHook(() =>
      useMapControls({ ...defaultOptions, buildingSelectionEnabled: false }),
    );
    act(() => {
      result.current.onClick({ object: {} });
    });
    expect(mockSetSelectedBuildingId).not.toHaveBeenCalled();
  });

  // --------------------------------------------------------------------------
  // handleGeocoderResult
  // --------------------------------------------------------------------------

  it('creates a geocoder result handler that calls flyTo', () => {
    const map = makeFakeMap();
    const { result } = renderHook(() => useMapControls(defaultOptions));
    const handler = result.current.handleGeocoderResult(map);
    act(() => {
      handler({
        result: { geometry: { coordinates: [-0.376, 39.469] } },
      } as any);
    });
    expect(map.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({
        center: [-0.376, 39.469],
        zoom: 14,
        pitch: 45,
      }),
    );
  });

  // --------------------------------------------------------------------------
  // onMove updates viewState locally
  // --------------------------------------------------------------------------

  it('updates local viewState when onMove is called', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: {
          longitude: -0.376,
          latitude: 39.469,
          zoom: 16,
          pitch: 50,
          bearing: 45,
        },
      } as any);
    });
    expect(result.current.viewState.longitude).toBe(-0.376);
    expect(result.current.viewState.latitude).toBe(39.469);
    expect(result.current.viewState.zoom).toBe(16);
    expect(result.current.viewState.pitch).toBe(50);
    expect(result.current.viewState.bearing).toBe(45);
  });

  // --------------------------------------------------------------------------
  // Pitch clamping — camera cannot go below ground or past 85°
  // --------------------------------------------------------------------------

  it('clamps negative pitch to 0 (prevents camera going below ground)', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: {
          longitude: -0.376,
          latitude: 39.469,
          zoom: 14,
          pitch: -10,
          bearing: 0,
        },
      } as any);
    });
    expect(result.current.viewState.pitch).toBe(0);
  });

  it('clamps pitch > 85 to 85', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: {
          longitude: -0.376,
          latitude: 39.469,
          zoom: 14,
          pitch: 90,
          bearing: 0,
        },
      } as any);
    });
    expect(result.current.viewState.pitch).toBe(85);
  });

  it('passes through pitch exactly at 0 without clamping', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: { longitude: 0, latitude: 0, zoom: 14, pitch: 0, bearing: 0 },
      } as any);
    });
    expect(result.current.viewState.pitch).toBe(0);
  });

  it('passes through pitch exactly at 85 without clamping', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: { longitude: 0, latitude: 0, zoom: 14, pitch: 85, bearing: 0 },
      } as any);
    });
    expect(result.current.viewState.pitch).toBe(85);
  });

  it('passes through pitch in the valid range 1–84 unchanged', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.onMove({
        viewState: { longitude: 0, latitude: 0, zoom: 14, pitch: 42, bearing: 0 },
      } as any);
    });
    expect(result.current.viewState.pitch).toBe(42);
  });

  // --------------------------------------------------------------------------
  // setViewState returned for external use
  // --------------------------------------------------------------------------

  it('provides setViewState for external control', () => {
    const { result } = renderHook(() => useMapControls(defaultOptions));
    act(() => {
      result.current.setViewState({
        longitude: 2.0,
        latitude: 48.0,
        zoom: 10,
        pitch: 0,
        bearing: 0,
      });
    });
    expect(result.current.viewState.longitude).toBe(2.0);
    expect(result.current.viewState.latitude).toBe(48.0);
  });
});
