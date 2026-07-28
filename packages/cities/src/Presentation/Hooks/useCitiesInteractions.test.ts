import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Vector2 } from 'three';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';
import { useCitiesInteractions } from './useCitiesInteractions';
import type { Building } from '../../Domain/Entities';

// ============================================================================
// Helpers
// ============================================================================

function makeGeoJsonFeature(coords: [number, number][]): unknown {
  return {
    properties: { buildingId: 'b1' },
    geometry: { type: 'Polygon', coordinates: [coords] },
  };
}

function makeBuilding(id: string, footprintMeters: Array<[number, number]>): Building {
  return {
    id,
    footprint: footprintMeters.map(([x, y]) => new Vector2(x, y)),
    height: 10,
    roofType: 'flat',
    attributes: {
      residents: 0,
      manager: 'Test',
      ipAddress: '0.0.0.0',
      securityLevel: 'low',
      buildingCode: 'T0',
      neighborhoodId: 'n0',
    },
  };
}

// ============================================================================
// Tests
// ============================================================================

describe('useCitiesInteractions', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
    useCitiesUIStore.getState().reset();
  });

  describe('handleBuildingClick', () => {
    it('selects a building when none is selected', () => {
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingClick(
          'b1',
          makeGeoJsonFeature([
            [0, 0],
            [1, 0],
            [1, 1],
          ]),
        );
      });
      expect(useCitiesUIStore.getState().selectedBuildingId).toBe('b1');
    });

    it('deselects when clicking the already-selected building', () => {
      useCitiesUIStore.getState().setSelectedBuildingId('b1');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingClick(
          'b1',
          makeGeoJsonFeature([
            [0, 0],
            [1, 0],
            [1, 1],
          ]),
        );
      });
      expect(useCitiesUIStore.getState().selectedBuildingId).toBeNull();
    });

    it('sets flyToTarget with height-aware zoom and random pitch 60-75', () => {
      const { result } = renderHook(() => useCitiesInteractions());
      const coords: [number, number][] = [
        [10, 20],
        [12, 20],
        [12, 22],
        [10, 22],
      ];
      act(() => {
        result.current.handleBuildingClick('b1', makeGeoJsonFeature(coords));
      });
      const target = useCitiesStore.getState().flyToTarget;
      expect(target).not.toBeNull();
      // height not in fixture → defaults to 20 → zoom range [16.75, 17.25)
      expect(target!.zoom).toBeGreaterThanOrEqual(16.75);
      expect(target!.zoom).toBeLessThan(17.25);
      expect(target!.pitch).toBeGreaterThanOrEqual(60);
      expect(target!.pitch).toBeLessThan(75);
    });

    it('flyToTarget centroid is mean of polygon coords', () => {
      const { result } = renderHook(() => useCitiesInteractions());
      // Square: corners at (10,20), (12,20), (12,22), (10,22) → centroid (11, 21)
      const coords: [number, number][] = [
        [10, 20],
        [12, 20],
        [12, 22],
        [10, 22],
      ];
      act(() => {
        result.current.handleBuildingClick('b1', makeGeoJsonFeature(coords));
      });
      const target = useCitiesStore.getState().flyToTarget;
      expect(target!.longitude).toBeCloseTo(11, 5);
      expect(target!.latitude).toBeCloseTo(21, 5);
    });

    it('does NOT set flyToTarget when deselecting', () => {
      useCitiesUIStore.getState().setSelectedBuildingId('b1');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingClick(
          'b1',
          makeGeoJsonFeature([
            [0, 0],
            [1, 0],
            [1, 1],
          ]),
        );
      });
      expect(useCitiesStore.getState().flyToTarget).toBeNull();
    });

    it('does not throw when feature has no geometry coords', () => {
      const { result } = renderHook(() => useCitiesInteractions());
      expect(() => {
        act(() => {
          result.current.handleBuildingClick('b1', {});
        });
      }).not.toThrow();
      expect(useCitiesUIStore.getState().selectedBuildingId).toBe('b1');
    });
  });

  describe('handleBuildingHover', () => {
    it('sets hoveredBuildingId', () => {
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingHover('b2');
      });
      expect(useCitiesUIStore.getState().hoveredBuildingId).toBe('b2');
    });

    it('clears hoveredBuildingId when called with null', () => {
      useCitiesUIStore.getState().setHoveredBuildingId('b2');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingHover(null);
      });
      expect(useCitiesUIStore.getState().hoveredBuildingId).toBeNull();
    });

    it('deduplicates — does not call hoverBuilding when id unchanged', () => {
      useCitiesUIStore.getState().setHoveredBuildingId('b2');
      const spy = vi.spyOn(useCitiesUIStore.getState(), 'setHoveredBuildingId');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingHover('b2');
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('handleBuildingSelect', () => {
    it('sets selectedBuildingId in the store', () => {
      const building = makeBuilding('b3', [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]);
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      expect(useCitiesUIStore.getState().selectedBuildingId).toBe('b3');
    });

    it('deselects when selecting the already-selected building', () => {
      const building = makeBuilding('b3', [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]);
      useCitiesUIStore.getState().setSelectedBuildingId('b3');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      expect(useCitiesUIStore.getState().selectedBuildingId).toBeNull();
    });

    it('sets flyToTarget with height-aware zoom and pitch 60-75', () => {
      const building = makeBuilding('b3', [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]);
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      const target = useCitiesStore.getState().flyToTarget;
      expect(target).not.toBeNull();
      // height=10 → log2(max(1,10/20))=0 → zoom in [16.75, 17.25)
      expect(target!.zoom).toBeGreaterThanOrEqual(16.75);
      expect(target!.zoom).toBeLessThan(17.25);
      expect(target!.pitch).toBeGreaterThanOrEqual(60);
      expect(target!.pitch).toBeLessThan(75);
    });

    it('flyToTarget longitude/latitude is the centroid of the footprint', () => {
      // Square footprint: corners at local (0,0),(100,0),(100,100),(0,100) m
      // centroid local: (50, 50) m
      // with default center lat=39.17, lon=-3.02
      const building = makeBuilding('b3', [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ]);
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      const target = useCitiesStore.getState().flyToTarget;
      const center = { lat: 39.17, lon: -3.02 };
      const metersPerDegreeLat = 111320;
      const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
      const expectedLon = center.lon + 50 / metersPerDegreeLon;
      const expectedLat = center.lat - 50 / metersPerDegreeLat;
      expect(target!.longitude).toBeCloseTo(expectedLon, 6);
      expect(target!.latitude).toBeCloseTo(expectedLat, 6);
    });

    it('does not set flyToTarget when deselecting', () => {
      const building = makeBuilding('b3', [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]);
      useCitiesUIStore.getState().setSelectedBuildingId('b3');
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      expect(useCitiesStore.getState().flyToTarget).toBeNull();
    });

    it('does not set flyToTarget when footprint is empty', () => {
      const building = makeBuilding('b3', []);
      const { result } = renderHook(() => useCitiesInteractions());
      act(() => {
        result.current.handleBuildingSelect(building);
      });
      expect(useCitiesUIStore.getState().selectedBuildingId).toBe('b3');
      expect(useCitiesStore.getState().flyToTarget).toBeNull();
    });
  });

  describe('handler stability', () => {
    it('returns stable handler references across re-renders', () => {
      const { result, rerender } = renderHook(() => useCitiesInteractions());
      const first = result.current;
      rerender();
      expect(result.current.handleBuildingClick).toBe(first.handleBuildingClick);
      expect(result.current.handleBuildingHover).toBe(first.handleBuildingHover);
      expect(result.current.handleBuildingSelect).toBe(first.handleBuildingSelect);
    });
  });
});
