/**
 * applyBuildingFilters unit tests
 *
 * Tests for the pure function filter engine — no stores, no React.
 */
import { describe, it, expect } from 'vitest';
import { Vector2 } from 'three';
import type { Building } from '../../Domain/Entities';
import { createBuilding } from '../../Domain/Entities';
import { applyBuildingFilters } from './applyBuildingFilters';
import type {
  CategoricalFilterValue,
  NumericFilterValue,
  TextFilterValue,
  BuildingFiltersState,
} from './applyBuildingFilters';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeBuildings(count: number): Building[] {
  const buildings: Building[] = [];
  for (let i = 0; i < count; i++) {
    buildings.push(
      createBuilding(
        `b-${i}`,
        [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1)],
        10 + i * 5, // heights: 10, 15, 20, ...
        'flat',
        {
          residents: 100 + i * 10,
          securityLevel: i % 3 === 0 ? 'high' : i % 3 === 1 ? 'medium' : 'low',
          neighborhoodId: `n-${i % 3}`,
          buildingCode: `C${i}`,
          manager: i % 2 === 0 ? 'Alice' : 'Bob',
          ipAddress: `10.0.${Math.floor(i / 10)}.${i % 256}`,
        },
      ),
    );
  }
  return buildings;
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('applyBuildingFilters', () => {
  // ── No filters ───────────────────────────────────────────────────────────

  it('returns all indices when no filters are active', () => {
    const buildings = makeBuildings(5);
    const filters: BuildingFiltersState = {};
    const result = applyBuildingFilters(buildings, filters);
    expect(result).toEqual([0, 1, 2, 3, 4]);
  });

  it('returns all indices when filters are present but all disabled', () => {
    const buildings = makeBuildings(5);
    const filters: BuildingFiltersState = {
      height: { enabled: false, min: 20, max: 30 },
    };
    const result = applyBuildingFilters(buildings, filters);
    expect(result).toEqual([0, 1, 2, 3, 4]);
  });

  // ── Empty input ──────────────────────────────────────────────────────────

  it('returns empty array for empty buildings input', () => {
    const result = applyBuildingFilters([], {});
    expect(result).toEqual([]);
  });

  // ── Categorical filter ───────────────────────────────────────────────────

  it('filters by categorical value (securityLevel = high)', () => {
    const buildings = makeBuildings(9); // securityLevel cycles: high, medium, low, high, ...
    const filters: BuildingFiltersState = {
      'attributes.securityLevel': {
        enabled: true,
        values: ['high'],
      } satisfies CategoricalFilterValue,
    };
    // high at indices 0, 3, 6
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 3, 6]);
  });

  it('filters by categorical with multiple values', () => {
    const buildings = makeBuildings(9);
    const filters: BuildingFiltersState = {
      'attributes.securityLevel': {
        enabled: true,
        values: ['high', 'medium'],
      } satisfies CategoricalFilterValue,
    };
    // high at 0, 3, 6; medium at 1, 4, 7
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 1, 3, 4, 6, 7]);
  });

  it('categorical with empty values shows all when enabled', () => {
    const buildings = makeBuildings(5);
    const filters: BuildingFiltersState = {
      'attributes.securityLevel': {
        enabled: true,
        values: [],
      } satisfies CategoricalFilterValue,
    };
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 1, 2, 3, 4]);
  });

  // ── Numeric filter ───────────────────────────────────────────────────────

  it('filters by numeric range (height between 20 and 30)', () => {
    const buildings = makeBuildings(10); // heights: 10, 15, 20, ..., 55
    const filters: BuildingFiltersState = {
      height: {
        enabled: true,
        min: 20,
        max: 30,
      } satisfies NumericFilterValue,
    };
    // heights 20, 25, 30 → indices 2, 3, 4
    expect(applyBuildingFilters(buildings, filters)).toEqual([2, 3, 4]);
  });

  it('numeric filter excludes buildings outside range', () => {
    const buildings = makeBuildings(8); // heights: 10, 15, 20, 25, 30, 35, 40, 45
    const filters: BuildingFiltersState = {
      height: {
        enabled: true,
        min: 0,
        max: 15,
      } satisfies NumericFilterValue,
    };
    // heights 10, 15 → indices 0, 1
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 1]);
  });

  it('numeric filter returns empty when range excludes all', () => {
    const buildings = makeBuildings(5);
    const filters: BuildingFiltersState = {
      height: {
        enabled: true,
        min: 999,
        max: 1000,
      } satisfies NumericFilterValue,
    };
    expect(applyBuildingFilters(buildings, filters)).toEqual([]);
  });

  // ── Text filter (search by name / text field) ────────────────────────────

  it('filters by text field (manager name)', () => {
    const buildings = makeBuildings(6); // manager: Alice, Bob, Alice, Bob, ...
    const filters: BuildingFiltersState = {
      'attributes.manager': {
        enabled: true,
        value: 'Alice',
      } satisfies TextFilterValue,
    };
    // Alice at even indices: 0, 2, 4
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 2, 4]);
  });

  it('text filter is case-insensitive', () => {
    const buildings = makeBuildings(4); // manager: Alice, Bob, Alice, Bob
    const filters: BuildingFiltersState = {
      'attributes.manager': {
        enabled: true,
        value: 'alice',
      } satisfies TextFilterValue,
    };
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 2]);
  });

  it('text filter supports partial match (substring)', () => {
    const buildings = makeBuildings(8); // buildingCode: C0, C1, C2, ...
    const filters: BuildingFiltersState = {
      'attributes.buildingCode': {
        enabled: true,
        value: '1',
      } satisfies TextFilterValue,
    };
    // C1, C10 (wait, only up to C7 for count=8). C1 at index 1
    expect(applyBuildingFilters(buildings, filters)).toEqual([1]);
  });

  // ── IP filter ────────────────────────────────────────────────────────────

  it('filters by IP subnet prefix', () => {
    // Create buildings with specific IPs
    const buildings = [
      createBuilding('b-0', [new Vector2(0, 0), new Vector2(1, 0)], 10, 'flat', {
        ipAddress: '10.0.0.1',
      }),
      createBuilding('b-1', [new Vector2(0, 0), new Vector2(1, 0)], 10, 'flat', {
        ipAddress: '10.0.0.2',
      }),
      createBuilding('b-2', [new Vector2(0, 0), new Vector2(1, 0)], 10, 'flat', {
        ipAddress: '192.168.1.1',
      }),
    ];
    const filters: BuildingFiltersState = {
      'attributes.ipAddress': {
        enabled: true,
        value: '10.0',
      } satisfies TextFilterValue,
    };
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 1]);
  });

  // ── Multiple filters combined ────────────────────────────────────────────

  it('combines categorical + numeric filters (AND logic)', () => {
    const buildings = makeBuildings(12); // heights: 10, 15, 20, ..., 65
    // securityLevel cycles: 0=high, 1=medium, 2=low, 3=high, ...
    const filters: BuildingFiltersState = {
      height: {
        enabled: true,
        min: 20,
        max: 40,
      } satisfies NumericFilterValue,
      'attributes.securityLevel': {
        enabled: true,
        values: ['high'],
      } satisfies CategoricalFilterValue,
    };
    // Height 20-40: indices 2(20),3(25),4(30),5(35),6(40)
    // Among those, securityLevel high at: 3(25, medium→NO), 6(40, high→YES), ...
    // Let's trace:
    //   idx 0: height=10, sec=high → height fails
    //   idx 1: height=15, sec=medium → height fails
    //   idx 2: height=20, sec=low → height passes, sec fails
    //   idx 3: height=25, sec=high → passes both ✓
    //   idx 4: height=30, sec=medium → height passes, sec fails
    //   idx 5: height=35, sec=low → height passes, sec fails
    //   idx 6: height=40, sec=high → passes both ✓
    //   idx 7: height=45, sec=medium → fails
    // Result: [3, 6]
    expect(applyBuildingFilters(buildings, filters)).toEqual([3, 6]);
  });

  it('combines text + numeric filters', () => {
    const buildings = makeBuildings(8);
    // heights: 10, 15, 20, 25, 30, 35, 40, 45
    // manager: Alice, Bob, Alice, Bob, ...
    const filters: BuildingFiltersState = {
      height: {
        enabled: true,
        min: 20,
        max: 40,
      } satisfies NumericFilterValue,
      'attributes.manager': {
        enabled: true,
        value: 'Alice',
      } satisfies TextFilterValue,
    };
    // Height 20-40 passes: indices 2(20,A),3(25,B→NO),4(30,A),5(35,B→NO),6(40,A)
    // Alice at: 2, 4, 6
    expect(applyBuildingFilters(buildings, filters)).toEqual([2, 4, 6]);
  });

  // ── Unknown field in filter ─────────────────────────────────────────────

  it('ignores unknown filter keys (no matching field)', () => {
    const buildings = makeBuildings(5);
    const filters: BuildingFiltersState = {
      nonExistentField: {
        enabled: true,
        values: ['should-not-match'],
      } satisfies CategoricalFilterValue,
    };
    // Unknown field → pass through, all buildings included
    expect(applyBuildingFilters(buildings, filters)).toEqual([0, 1, 2, 3, 4]);
  });
});
