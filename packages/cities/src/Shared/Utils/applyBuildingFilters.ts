/**
 * applyBuildingFilters — Pure function building filter engine
 *
 * Evaluates each building against all active (enabled) filters and returns
 * the indices of buildings that pass all filters.
 *
 * Pure function: ENTRADAS → SALIDAS, no side effects.
 * No React, Zustand, or store dependencies.
 *
 * Supports:
 *  - Categorical filters (e.g. roof type, security level)
 *  - Numeric filters (e.g. height range)
 *  - Text filters (case-insensitive substring search)
 *  - IP filters (subnet prefix matching)
 */

import type { Building } from '../../Domain/Entities';
import type { BuildingFieldDef } from '../../Infrastructure/Adapters/buildingFieldRegistry';
import { discoverBuildingFields } from '../../Infrastructure/Adapters/buildingFieldRegistry';

// ============================================================================
// Filter State Types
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

/**
 * Map of field key → filter value.
 * Only fields present in the map are filtered. Absent fields pass through.
 */
export type BuildingFiltersState = Record<string, BuildingFilterValue>;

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
 * @param buildings Full buildings array
 * @param filters Current filter state
 * @returns Indices of buildings that pass all enabled filters
 */
export function applyBuildingFilters(
  buildings: Building[],
  filters: BuildingFiltersState,
): number[] {
  if (buildings.length === 0) return [];

  // Discover fields from the first building
  const fields = discoverBuildingFields(buildings[0]);

  // Build a lookup: key → field def
  const fieldMap = new Map<string, BuildingFieldDef>();
  for (const field of fields) {
    fieldMap.set(field.key, field);
  }

  return buildings.reduce<number[]>((acc, building, index) => {
    for (const [key, filter] of Object.entries(filters)) {
      const field = fieldMap.get(key);
      if (!field) continue; // unknown field → pass

      switch (field.type) {
        case 'categorical':
          if (!evaluateCategorical(building, key, filter as CategoricalFilterValue)) return acc;
          break;
        case 'numeric':
          if (!evaluateNumeric(building, key, filter as NumericFilterValue)) return acc;
          break;
        case 'text':
          if (!evaluateText(building, key, filter as TextFilterValue)) return acc;
          break;
        case 'ip':
          if (!evaluateIp(building, key, filter as TextFilterValue)) return acc;
          break;
      }
    }
    acc.push(index);
    return acc;
  }, []);
}
