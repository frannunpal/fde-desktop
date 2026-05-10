/**
 * Building - Entity representing a generated building
 *
 * Each building has geometry (footprint, height, roof) and
 * deterministic attributes derived from the city seed.
 *
 * @see ACTION_PLAN.md - Vista de Atributos
 */

import { Vector2 } from 'three';

/**
 * Roof geometry types
 */
export type RoofType = 'flat' | 'gabled' | 'hipped' | 'mansard';

/**
 * Security levels for buildings
 */
export type SecurityLevel = 'low' | 'medium' | 'high' | 'critical';

/**
 * Neighborhood style types
 */
export type NeighborhoodStyle =
  | 'suburban'
  | 'downtown'
  | 'mediterranean'
  | 'industrial'
  | 'residential';

/**
 * Building attributes - all deterministically generated from seed
 */
export interface BuildingAttributes {
  /** Number of residents (proportional to floors and type) */
  residents: number;
  /** Building manager name */
  manager: string;
  /** IP address (coherent by subnet per neighborhood) */
  ipAddress: string;
  /** Security classification */
  securityLevel: SecurityLevel;
  /** Classification code */
  buildingCode: string;
  /** Assigned neighborhood */
  neighborhoodId: string;
  /** access code **/
  accessCode: string;
}

/**
 * Building entity
 */
export interface Building {
  /** Unique identifier */
  id: string;
  /** Building footprint as polygon of Vector2 points */
  footprint: Vector2[];
  /** Height in meters */
  height: number;
  /** Roof type */
  roofType: RoofType;
  /** Deterministic attributes */
  attributes: BuildingAttributes;
}

/**
 * Serialized building for worker transfer
 * Vector2 arrays are converted to plain objects
 */
export interface SerializedBuilding {
  id: string;
  footprint: Array<{ x: number; y: number }>;
  height: number;
  roofType: RoofType;
  attributes: BuildingAttributes;
}

/**
 * Serialize a Building for postMessage transfer
 */
export function serializeBuilding(building: Building): SerializedBuilding {
  return {
    id: building.id,
    footprint: building.footprint.map(v => ({ x: v.x, y: v.y })),
    height: building.height,
    roofType: building.roofType,
    attributes: building.attributes,
  };
}

/**
 * Deserialize a Building from postMessage data
 */
export function deserializeBuilding(data: SerializedBuilding): Building {
  return {
    id: data.id,
    footprint: data.footprint.map(p => new Vector2(p.x, p.y)),
    height: data.height,
    roofType: data.roofType,
    attributes: data.attributes,
  };
}

/**
 * Create a building with default attributes
 */
export function createBuilding(
  id: string,
  footprint: Vector2[],
  height: number,
  roofType: RoofType = 'flat',
  attributes?: Partial<BuildingAttributes>,
): Building {
  return {
    id,
    footprint,
    height,
    roofType,
    attributes: {
      residents: attributes?.residents ?? 0,
      manager: attributes?.manager ?? 'Unknown',
      ipAddress: attributes?.ipAddress ?? '0.0.0.0',
      securityLevel: attributes?.securityLevel ?? 'medium',
      buildingCode: attributes?.buildingCode ?? 'unknown',
      neighborhoodId: attributes?.neighborhoodId ?? 'unknown',
    },
  };
}
