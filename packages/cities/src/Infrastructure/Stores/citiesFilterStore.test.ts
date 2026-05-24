import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { useCitiesUIStore } from './citiesUIStore';
import type { Building } from '../../Domain/Entities';
import { createBuilding } from '../../Domain/Entities';
import type { CategoricalFilterValue, NumericFilterValue } from '../Adapters/applyBuildingFilters';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const store = () => useCitiesUIStore.getState();
const reset = () =>
  useCitiesUIStore.setState({
    buildingFilters: {},
    selectedBuildingId: null,
    filteredBuildingIndices: [],
    searchQuery: '',
    isFiltering: false,
    filterPanelOpen: false,
    draftNumericFilters: {},
    hoveredBuildingId: null,
  });

function makeBuildings(count: number): Building[] {
  const buildings: Building[] = [];
  for (let i = 0; i < count; i++) {
    buildings.push(
      createBuilding(
        `b-${i}`,
        [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1)],
        10 + i * 5,
        'flat',
        {
          residents: 100 + i * 10,
          securityLevel: i % 3 === 0 ? 'high' : i % 3 === 1 ? 'medium' : 'low',
          neighborhoodId: `n-${i % 3}`,
          buildingCode: `C${i}`,
        },
      ),
    );
  }
  return buildings;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('citiesFilterStore', () => {
  beforeEach(reset);

  // ── Default state ─────────────────────────────────────────────────────────

  describe('default state', () => {
    it('has empty buildingFilters', () => {
      expect(store().buildingFilters).toEqual({});
    });

    it('has null selectedBuildingId', () => {
      expect(store().selectedBuildingId).toBeNull();
    });

    it('has empty filteredBuildingIndices', () => {
      expect(store().filteredBuildingIndices).toEqual([]);
    });

    it('has empty searchQuery', () => {
      expect(store().searchQuery).toBe('');
    });

    it('has isFiltering false', () => {
      expect(store().isFiltering).toBe(false);
    });
  });

  // ── setSelectedBuildingId ─────────────────────────────────────────────────

  describe('setSelectedBuildingId', () => {
    it('sets selectedBuildingId', () => {
      store().setSelectedBuildingId('b-42');
      expect(store().selectedBuildingId).toBe('b-42');
    });

    it('overwrites previous selection', () => {
      store().setSelectedBuildingId('b-1');
      store().setSelectedBuildingId('b-2');
      expect(store().selectedBuildingId).toBe('b-2');
    });

    it('sets to null to deselect', () => {
      store().setSelectedBuildingId('b-1');
      store().setSelectedBuildingId(null);
      expect(store().selectedBuildingId).toBeNull();
    });
  });

  // ── setBuildingFilter ─────────────────────────────────────────────────────

  describe('setBuildingFilter', () => {
    it('adds a new filter', () => {
      const filter: NumericFilterValue = { enabled: true, min: 10, max: 100 };
      store().setBuildingFilter('height', filter);
      expect(store().buildingFilters['height']).toEqual(filter);
    });

    it('overwrites an existing filter', () => {
      store().setBuildingFilter('height', { enabled: true, min: 10, max: 100 });
      store().setBuildingFilter('height', { enabled: true, min: 20, max: 50 });
      expect(store().buildingFilters['height']).toEqual({ enabled: true, min: 20, max: 50 });
    });

    it('preserves other filters', () => {
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().setBuildingFilter('floors', { enabled: false, min: 1, max: 10 });
      expect(store().buildingFilters['height']).toBeDefined();
      expect(store().buildingFilters['floors']).toBeDefined();
    });
  });

  // ── clearBuildingFilters ──────────────────────────────────────────────────

  describe('clearBuildingFilters', () => {
    it('resets buildingFilters to empty', () => {
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().clearBuildingFilters();
      expect(store().buildingFilters).toEqual({});
    });

    it('resets filteredBuildingIndices to empty', () => {
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().clearBuildingFilters();
      expect(store().filteredBuildingIndices).toEqual([]);
    });

    it('resets isFiltering to false', () => {
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().clearBuildingFilters();
      expect(store().isFiltering).toBe(false);
    });

    it('does NOT affect selectedBuildingId or searchQuery', () => {
      store().setSelectedBuildingId('b-5');
      store().setSearchQuery('test');
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().clearBuildingFilters();
      expect(store().selectedBuildingId).toBe('b-5');
      expect(store().searchQuery).toBe('test');
    });
  });

  // ── setSearchQuery ────────────────────────────────────────────────────────

  describe('setSearchQuery', () => {
    it('sets searchQuery', () => {
      store().setSearchQuery('test-query');
      expect(store().searchQuery).toBe('test-query');
    });

    it('overwrites previous query', () => {
      store().setSearchQuery('first');
      store().setSearchQuery('second');
      expect(store().searchQuery).toBe('second');
    });
  });

  // ── recalculateFilters ────────────────────────────────────────────────────

  describe('recalculateFilters', () => {
    it('returns all indices when no filters active', async () => {
      const buildings = makeBuildings(5);
      await store().recalculateFilters(buildings);
      expect(store().filteredBuildingIndices).toEqual([0, 1, 2, 3, 4]);
      expect(store().isFiltering).toBe(false);
    });

    it('filters by numeric range', async () => {
      const buildings = makeBuildings(10); // heights: 10, 15, 20, ..., 55
      store().setBuildingFilter('height', {
        enabled: true,
        min: 20,
        max: 30,
      } as NumericFilterValue);
      await store().recalculateFilters(buildings);
      // heights 20, 25, 30 → buildings at indices 2, 3, 4
      expect(store().filteredBuildingIndices).toEqual([2, 3, 4]);
      // isFiltering is false because recalculation completed (async done)
      expect(store().isFiltering).toBe(false);
    });

    it('filters by categorical value', async () => {
      const buildings = makeBuildings(9); // securityLevel cycles: high, medium, low
      store().setBuildingFilter('attributes.securityLevel', {
        enabled: true,
        values: ['high'],
      } as CategoricalFilterValue);
      await store().recalculateFilters(buildings);
      // high at indices 0, 3, 6
      expect(store().filteredBuildingIndices).toEqual([0, 3, 6]);
    });

    it('recalculates after filter change', async () => {
      const buildings = makeBuildings(10);
      store().setBuildingFilter('height', {
        enabled: true,
        min: 20,
        max: 30,
      } as NumericFilterValue);
      await store().recalculateFilters(buildings);
      expect(store().filteredBuildingIndices).toEqual([2, 3, 4]);

      store().setBuildingFilter('height', {
        enabled: false,
        min: 20,
        max: 30,
      } as NumericFilterValue);
      await store().recalculateFilters(buildings);
      expect(store().filteredBuildingIndices).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(store().isFiltering).toBe(false);
    });

    it('returns empty arrays when filters exclude all', async () => {
      const buildings = makeBuildings(5);
      store().setBuildingFilter('height', {
        enabled: true,
        min: 999,
        max: 1000,
      } as NumericFilterValue);
      await store().recalculateFilters(buildings);
      expect(store().filteredBuildingIndices).toEqual([]);
    });

    it('returns empty array for empty buildings', async () => {
      await store().recalculateFilters([]);
      expect(store().filteredBuildingIndices).toEqual([]);
    });
  });

  // ── reset ─────────────────────────────────────────────────────────────────

  describe('reset', () => {
    it('resets all state to defaults', () => {
      store().setSelectedBuildingId('b-1');
      store().setBuildingFilter('height', { enabled: true, min: 0, max: 100 });
      store().setSearchQuery('test');
      store().reset();
      const s = store();
      expect(s.buildingFilters).toEqual({});
      expect(s.selectedBuildingId).toBeNull();
      expect(s.filteredBuildingIndices).toEqual([]);
      expect(s.searchQuery).toBe('');
      expect(s.isFiltering).toBe(false);
    });
  });
});
