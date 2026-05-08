/**
 * Test factories for the cities package.
 *
 * Mirrors the pattern from packages/core/src/test/Utils/testFactories.ts.
 * Each factory accepts an optional `overrides` partial so tests can stay
 * minimal while remaining type-safe.
 *
 * @example
 * const building = createMockBuilding({ id: 'b-99', height: 5 });
 * const mapData  = createMockGeneratedMapData();
 * const result   = createMockSerializedResult({ buildings: [mockSerializedBuilding()] });
 */

import { Vector2 } from 'three';
import type { Building, BuildingAttributes, RoofType } from '../Domain/Entities/Building';
import type { GeneratedMapData } from '../Application/Ports/IMapGenerator';
import {
  serializePaths,
  type SerializedGenerationResult,
} from '../Domain/ValueObjects/Serialization';

// ============================================================================
// Building
// ============================================================================

export function createMockBuildingAttributes(
  overrides: Partial<BuildingAttributes> = {},
): BuildingAttributes {
  return {
    residents: 4,
    manager: 'Test Manager',
    ipAddress: '192.168.0.1',
    securityLevel: 'low',
    buildingCode: 'RES-001',
    neighborhoodId: 'n-default',
    ...overrides,
  };
}

export function createMockBuilding(overrides: Partial<Building> = {}): Building {
  return {
    id: 'building-0',
    footprint: [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10), new Vector2(0, 10)],
    height: 10,
    roofType: 'flat' as RoofType,
    attributes: createMockBuildingAttributes(),
    ...overrides,
  };
}

// ============================================================================
// GeneratedMapData (domain, Vector2-based)
// ============================================================================

export function createMockGeneratedMapData(
  overrides: Partial<GeneratedMapData> = {},
): GeneratedMapData {
  return {
    roads: { main: [], major: [], minor: [] },
    coastline: [],
    seaPolygon: [],
    riverPolygon: [],
    coastlineRoads: [],
    secondaryRiver: [],
    parks: [],
    ...overrides,
  };
}

// ============================================================================
// SerializedGenerationResult (worker transfer format, ShapeData-based)
// ============================================================================

export function createMockSerializedBuilding(
  overrides: Partial<SerializedGenerationResult['buildings'][number]> = {},
): SerializedGenerationResult['buildings'][number] {
  return {
    id: 'building-0',
    footprint: serializePaths([
      [new Vector2(0, 0), new Vector2(10, 0), new Vector2(10, 10), new Vector2(0, 10)],
    ]),
    height: 10,
    roofType: 'flat',
    attributes: {
      residents: 4,
      manager: 'Test Manager',
      ipAddress: '192.168.0.1',
      securityLevel: 'low',
      buildingCode: 'RES-001',
      neighborhoodId: 'n-default',
    },
    ...overrides,
  };
}

export function createMockSerializedResult(
  overrides: Partial<SerializedGenerationResult> = {},
): SerializedGenerationResult {
  return {
    map2D: {
      roads: {
        main: serializePaths([]),
        major: serializePaths([]),
        minor: serializePaths([]),
      },
      coastline: serializePaths([]),
      seaPolygon: serializePaths([]),
      riverPolygon: serializePaths([]),
      coastlineRoads: serializePaths([]),
      secondaryRiver: serializePaths([]),
      parks: serializePaths([]),
    },
    buildings: [],
    ...overrides,
  };
}
