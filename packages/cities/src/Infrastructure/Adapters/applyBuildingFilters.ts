/**
 * applyBuildingFilters — Generic building filter engine
 *
 * Iterates the building field registry + current filter state and evaluates
 * each building against all active (enabled) filters.
 *
 * ADDING A NEW FILTER FIELD:
 *  - Add it to the registry (buildingFieldRegistry.ts)
 *  - Add filter state to the store
 *  - This function picks it up automatically — no changes needed here
 */

import type { Building } from '../../Domain/Entities';
import type { BuildingFieldDef } from './buildingFieldRegistry';
import { discoverBuildingFields } from './buildingFieldRegistry';

// ============================================================================
// Filter State Types (shared with store)
// ============================================================================

export interface CategoricalFilterValue {
  /** When disabled, show all values */
  enabled: boolean;
  /** Selected values to show. Empty array = show all (when enabled) */
  values: string[];
}

export interface NumericFilterValue {
  enabled: boolean;
  min: number;
  max: number;
}

export interface TextFilterValue {
  enabled: boolean;
  /** Search substring (case-insensitive) */
  value: string;
}

/** Union of all filter value types */
export type BuildingFilterValue = CategoricalFilterValue | NumericFilterValue | TextFilterValue;

// ============================================================================
// Filter State shape
// ============================================================================

/**
 * Map of field key → filter value.
 * Only fields present in the map are filtered. Absent fields pass through.
 */
export type BuildingFiltersState = Record<string, BuildingFilterValue>;

// ============================================================================
// Default filter values
// ============================================================================

/** Create default (disabled) filter state from a fields definition */
export function createDefaultFilterState(fields: BuildingFieldDef[]): BuildingFiltersState {
  const state: BuildingFiltersState = {};
  for (const field of fields) {
    switch (field.type) {
      case 'categorical':
        state[field.key] = { enabled: false, values: [] } satisfies CategoricalFilterValue;
        break;
      case 'numeric':
        state[field.key] = {
          enabled: false,
          min: field.range?.min ?? 0,
          max: field.range?.max ?? 1000,
        } satisfies NumericFilterValue;
        break;
      case 'text':
      case 'ip':
        state[field.key] = { enabled: false, value: '' } satisfies TextFilterValue;
        break;
    }
  }
  return state;
}

// ============================================================================
// Value extractors (get a filterable value from a building for a given key)
// ============================================================================

/**
 * Extract a value from a Building by dot-path key.
 * e.g. 'height' → building.height
 * e.g. 'attributes.securityLevel' → building.attributes.securityLevel
 */
function getBuildingValue(building: Building, key: string): unknown {
  const parts = key.split('.');
  let value: unknown = building;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

// ============================================================================
// Filter evaluators (one per filter type)
// ============================================================================

function evaluateCategorical(
  building: Building,
  key: string,
  filter: CategoricalFilterValue,
): boolean {
  if (!filter.enabled) return true;
  if (filter.values.length === 0) return true; // show all
  const value = getBuildingValue(building, key);
  return filter.values.includes(String(value ?? ''));
}

function evaluateNumeric(building: Building, key: string, filter: NumericFilterValue): boolean {
  if (!filter.enabled) return true;
  const value = getBuildingValue(building, key);
  if (typeof value !== 'number') return true;
  return value >= filter.min && value <= filter.max;
}

function evaluateText(building: Building, key: string, filter: TextFilterValue): boolean {
  if (!filter.enabled || !filter.value) return true;
  const value = getBuildingValue(building, key);
  return String(value ?? '')
    .toLowerCase()
    .includes(filter.value.toLowerCase());
}

function evaluateIp(building: Building, key: string, filter: TextFilterValue): boolean {
  if (!filter.enabled || !filter.value) return true;
  const ip = String(getBuildingValue(building, key) ?? '');
  // Support subnet matching: "10.0" matches "10.0.1.5", "10.0.2.8" etc.
  return ip.startsWith(filter.value);
}

// ============================================================================
// Main filter function
// ============================================================================

/**
 * Apply all active filters to a buildings array.
 *
 * @param buildings Full buildings array from the store
 * @param filters Current filter state from the store
 * @returns Filtered buildings array
 */
export function applyBuildingFilters(
  buildings: Building[],
  filters: BuildingFiltersState,
): Building[] {
  if (buildings.length === 0) return [];

  // Discover fields from the first building
  const fields = discoverBuildingFields(buildings[0]);

  // Build a lookup: key → field def
  const fieldMap = new Map<string, BuildingFieldDef>();
  for (const field of fields) {
    fieldMap.set(field.key, field);
  }

  return buildings.filter(building => {
    for (const [key, filter] of Object.entries(filters)) {
      const field = fieldMap.get(key);
      if (!field) continue; // unknown field → pass

      switch (field.type) {
        case 'categorical':
          if (!evaluateCategorical(building, key, filter as CategoricalFilterValue)) return false;
          break;
        case 'numeric':
          if (!evaluateNumeric(building, key, filter as NumericFilterValue)) return false;
          break;
        case 'text':
          if (!evaluateText(building, key, filter as TextFilterValue)) return false;
          break;
        case 'ip':
          if (!evaluateIp(building, key, filter as TextFilterValue)) return false;
          break;
      }
    }
    return true;
  });
}

/**
 * Count how many filters are currently active (enabled + non-default).
 */
export function countActiveFilters(filters: BuildingFiltersState): number {
  let count = 0;
  for (const [, filter] of Object.entries(filters)) {
    if (!filter.enabled) continue;
    count++;
  }
  return count;
}
