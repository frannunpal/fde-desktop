/**
 * Tests for RegionalProfile
 */

import { describe, it, expect } from 'bun:test';
import {
  REGIONAL_PROFILES,
  getProfile,
  getProfileIds,
  validateRoofWeights,
  type NeighborhoodStyle,
} from './RegionalProfile';

describe('RegionalProfile', () => {
  describe('REGIONAL_PROFILES', () => {
    it('has all 5 required profiles', () => {
      const requiredProfiles: NeighborhoodStyle[] = [
        'suburban',
        'downtown',
        'mediterranean',
        'industrial',
        'residential',
      ];

      requiredProfiles.forEach(profile => {
        expect(REGIONAL_PROFILES[profile]).toBeDefined();
      });
    });

    it('each profile has all required fields', () => {
      Object.values(REGIONAL_PROFILES).forEach(profile => {
        expect(profile.id).toBeDefined();
        expect(profile.name).toBeDefined();
        expect(profile.height).toBeDefined();
        expect(profile.height.min).toBeGreaterThanOrEqual(0);
        expect(profile.height.max).toBeGreaterThan(profile.height.min);
        expect(profile.roofWeights).toBeDefined();
        expect(profile.lot).toBeDefined();
        expect(profile.network).toBeDefined();
        expect(profile.color).toBeDefined();
      });
    });

    it('roof weights sum to approximately 1', () => {
      Object.values(REGIONAL_PROFILES).forEach(profile => {
        const sum =
          profile.roofWeights.flat +
          profile.roofWeights.gabled +
          profile.roofWeights.hipped +
          profile.roofWeights.mansard;
        expect(sum).toBeCloseTo(1, 1);
      });
    });

    it('height constraints are sensible', () => {
      Object.values(REGIONAL_PROFILES).forEach(profile => {
        expect(profile.height.min).toBeGreaterThan(0);
        expect(profile.height.max).toBeGreaterThan(profile.height.min);
      });
    });

    it('suburban has gabled roofs preference', () => {
      const suburban = REGIONAL_PROFILES.suburban;
      expect(suburban.roofWeights.gabled).toBeGreaterThan(0.5);
    });

    it('downtown has flat roofs preference', () => {
      const downtown = REGIONAL_PROFILES.downtown;
      expect(downtown.roofWeights.flat).toBeGreaterThan(0.8);
    });

    it('industrial has mostly flat roofs', () => {
      const industrial = REGIONAL_PROFILES.industrial;
      expect(industrial.roofWeights.flat).toBeGreaterThan(0.9);
    });

    it('mediterranean has hipped roofs preference', () => {
      const mediterranean = REGIONAL_PROFILES.mediterranean;
      expect(mediterranean.roofWeights.hipped).toBeGreaterThan(0.5);
    });
  });

  describe('getProfile', () => {
    it('returns correct profile by id', () => {
      const suburban = getProfile('suburban');
      expect(suburban.id).toBe('suburban');
      expect(suburban.name).toBe('Suburban');
    });

    it('downtown has highest buildings', () => {
      const downtown = getProfile('downtown');
      expect(downtown.height.max).toBe(100);
    });
  });

  describe('getProfileIds', () => {
    it('returns array of profile ids', () => {
      const ids = getProfileIds();
      expect(ids).toHaveLength(5);
      expect(ids).toContain('suburban');
      expect(ids).toContain('downtown');
    });
  });

  describe('validateRoofWeights', () => {
    it('returns true for valid weights', () => {
      const validWeights = {
        flat: 0.25,
        gabled: 0.25,
        hipped: 0.25,
        mansard: 0.25,
      };
      expect(validateRoofWeights(validWeights)).toBe(true);
    });

    it('returns false for weights not summing to 1', () => {
      const invalidWeights = {
        flat: 0.5,
        gabled: 0.5,
        hipped: 0.5,
        mansard: 0.5,
      };
      expect(validateRoofWeights(invalidWeights)).toBe(false);
    });

    it('allows tolerance', () => {
      const slightlyOff = {
        flat: 0.26,
        gabled: 0.26,
        hipped: 0.24,
        mansard: 0.24,
      };
      expect(validateRoofWeights(slightlyOff, 0.05)).toBe(true);
    });

    it('each predefined profile has valid weights', () => {
      Object.values(REGIONAL_PROFILES).forEach(profile => {
        expect(validateRoofWeights(profile.roofWeights)).toBe(true);
      });
    });
  });

  describe('network config', () => {
    it('each profile has valid subnet prefix', () => {
      Object.values(REGIONAL_PROFILES).forEach(profile => {
        expect(profile.network.subnetPrefix).toMatch(/^\d+\.\d+$/);
      });
    });

    it('downtown uses corporate subnet', () => {
      expect(REGIONAL_PROFILES.downtown.network.subnetPrefix).toBe('172.16');
    });

    it('industrial uses separate subnet', () => {
      expect(REGIONAL_PROFILES.industrial.network.subnetPrefix).toBe('10.10');
    });
  });
});