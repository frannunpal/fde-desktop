/**
 * RegionalProfile - Style profiles for different neighborhoods
 *
 * Each neighborhood has a distinct character that affects:
 * - Building heights
 * - Roof type distribution
 * - Lot density
 * - IP subnet ranges
 *
 * @see ACTION_PLAN.md - Vista RegionalProfiles
 */

import { Vector2 } from 'three';
import type { NeighborhoodStyle } from './Building';

// Re-export for convenience
export type { NeighborhoodStyle } from './Building';

/**
 * Height distribution types
 */
export type HeightDistribution = 'uniform' | 'bimodal' | 'exponential';

/**
 * Weight configuration for roof types
 * All weights should sum to approximately 1.0
 */
export interface RoofWeights {
  flat: number;
  gabled: number;
  hipped: number;
  mansard: number;
}

/**
 * Height constraints for a neighborhood
 */
export interface HeightConstraints {
  /** Minimum height in meters */
  min: number;
  /** Maximum height in meters */
  max: number;
  /** Distribution type */
  distribution: HeightDistribution;
}

/**
 * Lot parameters for building generation
 */
export interface LotParams {
  /** Minimum lot area in square meters */
  minArea: number;
  /** Maximum lot area in square meters */
  maxArea: number;
  /** Typical residents per floor */
  densityPerFloor: [number, number];
}

/**
 * Network configuration for a neighborhood
 */
export interface NetworkConfig {
  /** IP subnet prefix (e.g., '10.0', '192.168') */
  subnetPrefix: string;
  /** Starting octet for third position */
  subnetRange: [number, number];
}

/**
 * Complete regional profile definition
 */
export interface RegionalProfile {
  /** Profile identifier */
  id: NeighborhoodStyle;
  /** Human-readable name */
  name: string;
  /** Height constraints for buildings */
  height: HeightConstraints;
  /** Roof type probability weights */
  roofWeights: RoofWeights;
  /** Lot generation parameters */
  lot: LotParams;
  /** Network configuration */
  network: NetworkConfig;
  /** Color for visualization (hex string) */
  color: string;
  /** If true, height is quantized to whole floor units (floorHeight) */
  discreteFloors?: boolean;
  /** Floor height in meters (default 3.5) when discreteFloors is true */
  floorHeight?: number;
  /** If true, building height is scaled by distance from city center (taller downtown) */
  downtownScaling?: boolean;
}

/**
 * Predefined regional profiles
 */
export const REGIONAL_PROFILES: Record<NeighborhoodStyle, RegionalProfile> = {
  suburban: {
    id: 'suburban',
    name: 'Suburban',
    height: {
      min: 8,
      max: 15,
      distribution: 'uniform',
    },
    roofWeights: {
      flat: 0.15,
      gabled: 0.6,
      hipped: 0.2,
      mansard: 0.05,
    },
    lot: {
      minArea: 150,
      maxArea: 400,
      densityPerFloor: [2, 4],
    },
    network: {
      subnetPrefix: '10.0',
      subnetRange: [1, 254],
    },
    color: '#7cb342', // Light green
  },

  downtown: {
    id: 'downtown',
    name: 'Downtown',
    height: {
      min: 30,
      max: 100,
      distribution: 'exponential',
    },
    roofWeights: {
      flat: 0.85,
      gabled: 0.05,
      hipped: 0.05,
      mansard: 0.05,
    },
    lot: {
      minArea: 200,
      maxArea: 800,
      densityPerFloor: [10, 50],
    },
    network: {
      subnetPrefix: '172.16',
      subnetRange: [1, 254],
    },
    color: '#1976d2',
    discreteFloors: true,
    floorHeight: 3.5,
    downtownScaling: true,
  },

  mediterranean: {
    id: 'mediterranean',
    name: 'Mediterranean',
    height: {
      min: 6,
      max: 20,
      distribution: 'uniform',
    },
    roofWeights: {
      flat: 0.15,
      gabled: 0.15,
      hipped: 0.6,
      mansard: 0.1,
    },
    lot: {
      minArea: 100,
      maxArea: 300,
      densityPerFloor: [3, 8],
    },
    network: {
      subnetPrefix: '192.168',
      subnetRange: [1, 254],
    },
    color: '#ff9800', // Orange
  },

  industrial: {
    id: 'industrial',
    name: 'Industrial',
    height: {
      min: 10,
      max: 40,
      distribution: 'bimodal',
    },
    roofWeights: {
      flat: 0.95,
      gabled: 0.02,
      hipped: 0.02,
      mansard: 0.01,
    },
    lot: {
      minArea: 500,
      maxArea: 2000,
      densityPerFloor: [0, 5],
    },
    network: {
      subnetPrefix: '10.10',
      subnetRange: [1, 254],
    },
    color: '#616161', // Gray
  },

  residential: {
    id: 'residential',
    name: 'Residential',
    height: {
      min: 10,
      max: 35,
      distribution: 'uniform',
    },
    roofWeights: {
      flat: 0.25,
      gabled: 0.35,
      hipped: 0.25,
      mansard: 0.15,
    },
    lot: {
      minArea: 120,
      maxArea: 350,
      densityPerFloor: [5, 15],
    },
    network: {
      subnetPrefix: '192.168',
      subnetRange: [1, 254],
    },
    color: '#ab47bc', // Purple
  },
};

/**
 * Zone definition for neighborhood assignment
 */
export interface Zone {
  /** Zone identifier */
  id: string;
  /** Profile to apply */
  profile: NeighborhoodStyle;
  /** Center point of the zone */
  center: Vector2;
  /** Radius of influence */
  radius: number;
}

/**
 * Get a profile by its ID
 */
export function getProfile(id: NeighborhoodStyle): RegionalProfile {
  return REGIONAL_PROFILES[id];
}

/**
 * Get all profile IDs
 */
export function getProfileIds(): NeighborhoodStyle[] {
  return Object.keys(REGIONAL_PROFILES) as NeighborhoodStyle[];
}

/**
 * Validate that roof weights sum to approximately 1.0
 */
export function validateRoofWeights(weights: RoofWeights, tolerance = 0.01): boolean {
  const sum = weights.flat + weights.gabled + weights.hipped + weights.mansard;
  return Math.abs(sum - 1.0) <= tolerance;
}
