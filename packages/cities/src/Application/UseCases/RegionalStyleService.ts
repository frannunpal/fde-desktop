/**
 * RegionalStyleService - Assign regional profiles to buildings
 *
 * Assigns neighborhood profiles based on geographical zones.
 *
 * @see ACTION_PLAN.md - Fase 6
 */

import { Vector2 } from 'three';
import { SeededRandom } from './SeededRandom';
import {
  REGIONAL_PROFILES,
  getProfile,
  type RegionalProfile,
  type NeighborhoodStyle,
} from '../../Domain/Entities/RegionalProfile';

/**
 * Zone definition for profile assignment
 */
export interface Zone {
  id: string;
  profile: NeighborhoodStyle;
  center: Vector2;
  radius: number;
}

/**
 * Parameters for zone creation
 */
export interface ZoneParams {
  width: number;
  height: number;
  numZones?: number;
}

/**
 * Service for assigning regional styles to buildings
 */
export class RegionalStyleService {
  private zones: Zone[] = [];

  /**
   * Create zones for the city
   */
  createZones(params: ZoneParams, rng: SeededRandom): void {
    const numZones = params.numZones ?? 5;
    this.zones = [];

    const profiles: NeighborhoodStyle[] = [
      'suburban',
      'downtown',
      'mediterranean',
      'industrial',
      'residential',
    ];

    // Shuffle profiles for random assignment
    const shuffled = rng.shuffle(profiles);

    for (let i = 0; i < numZones; i++) {
      const profile = shuffled[i % shuffled.length];

      // Distribute centers across the map
      const angle = (i / numZones) * Math.PI * 2;
      const radiusFactor = 0.3 + rng.next() * 0.4; // 30-70% from center

      const centerX = params.width / 2 + Math.cos(angle) * params.width * radiusFactor;
      const centerY = params.height / 2 + Math.sin(angle) * params.height * radiusFactor;

      this.zones.push({
        id: `zone-${i}`,
        profile,
        center: new Vector2(centerX, centerY),
        radius: Math.min(params.width, params.height) * (0.2 + rng.next() * 0.3),
      });
    }

    // Ensure downtown is near center
    const downtownIndex = this.zones.findIndex(z => z.profile === 'downtown');
    if (downtownIndex >= 0) {
      this.zones[downtownIndex].center = new Vector2(
        params.width / 2 + (rng.next() - 0.5) * params.width * 0.2,
        params.height / 2 + (rng.next() - 0.5) * params.height * 0.2,
      );
    }
  }

  /**
   * Get zones
   */
  getZones(): Zone[] {
    return this.zones;
  }

  /**
   * Find the nearest zone for a point
   */
  findProfileForBuilding(point: Vector2): RegionalProfile {
    if (this.zones.length === 0) {
      return REGIONAL_PROFILES.residential;
    }

    let nearestZone = this.zones[0];
    let minDistance = Infinity;

    for (const zone of this.zones) {
      const distance = point.distanceTo(zone.center);

      // Weight by radius - zones with larger radius have more influence
      const weightedDistance = distance - zone.radius * 0.5;

      if (weightedDistance < minDistance) {
        minDistance = weightedDistance;
        nearestZone = zone;
      }
    }

    return getProfile(nearestZone.profile);
  }

  /**
   * Assign profiles to buildings based on location
   */
  assignProfiles(
    buildingFootprints: Vector2[][],
    rng: SeededRandom,
    params: ZoneParams,
  ): Array<{ footprint: Vector2[]; profile: RegionalProfile; centroid: Vector2 }> {
    // Create zones if not exists
    if (this.zones.length === 0) {
      this.createZones(params, rng);
    }

    const assignments: Array<{
      footprint: Vector2[];
      profile: RegionalProfile;
      centroid: Vector2;
    }> = [];

    for (const footprint of buildingFootprints) {
      const centroid = this.getCentroid(footprint);
      const profile = this.findProfileForBuilding(centroid);

      assignments.push({ footprint, profile, centroid });
    }

    return assignments;
  }

  /**
   * Apply profile to generate height and roof type
   */
  applyProfile(
    profile: RegionalProfile,
    rng: SeededRandom,
  ): { height: number; roofType: 'flat' | 'gabled' | 'hipped' | 'mansard' } {
    // Generate height based on distribution
    let height = rng.distribution(
      profile.height.distribution,
      profile.height.min,
      profile.height.max,
    );

    // Quantize to discrete floor units when enabled
    if (profile.discreteFloors) {
      const floorH = profile.floorHeight ?? 3.5;
      height = Math.round(height / floorH) * floorH;
      height = Math.max(height, profile.height.min);
    }

    // Choose roof type based on weights
    const roofTypes: Array<'flat' | 'gabled' | 'hipped' | 'mansard'> = [
      'flat',
      'gabled',
      'hipped',
      'mansard',
    ];
    const weights = [
      profile.roofWeights.flat,
      profile.roofWeights.gabled,
      profile.roofWeights.hipped,
      profile.roofWeights.mansard,
    ];

    const roofType = rng.weighted(roofTypes, weights);

    return { height, roofType };
  }

  /**
   * Calculate centroid of a polygon
   */
  private getCentroid(polygon: Vector2[]): Vector2 {
    if (polygon.length === 0) {
      return new Vector2(0, 0);
    }

    const sum = new Vector2(0, 0);
    for (const v of polygon) {
      sum.add(v);
    }
    return sum.divideScalar(polygon.length);
  }
}
