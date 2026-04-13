/**
 * RegionalStyleService Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { RegionalStyleService } from './RegionalStyleService';
import { SeededRandom } from './SeededRandom';
import { REGIONAL_PROFILES } from '../../domain/entities/RegionalProfile';

describe('RegionalStyleService', () => {
  let service: RegionalStyleService;
  let rng: SeededRandom;

  beforeEach(() => {
    service = new RegionalStyleService();
    rng = new SeededRandom('test-seed');
  });

  describe('constructor', () => {
    it('should create service with empty zones', () => {
      expect(service.getZones()).toHaveLength(0);
    });
  });

  describe('createZones', () => {
    it('should create zones with default count', () => {
      service.createZones({ width: 800, height: 600 }, rng);
      expect(service.getZones()).toHaveLength(5);
    });

    it('should create zones with custom count', () => {
      service.createZones({ width: 800, height: 600, numZones: 3 }, rng);
      expect(service.getZones()).toHaveLength(3);
    });

    it('should assign different profiles to zones', () => {
      service.createZones({ width: 800, height: 600 }, rng);
      const profiles = service.getZones().map(z => z.profile);
      const unique = new Set(profiles);
      expect(unique.size).toBeGreaterThan(1);
    });

    it('should place downtown zone near center', () => {
      service.createZones({ width: 800, height: 600 }, rng);
      const downtownZone = service.getZones().find(z => z.profile === 'downtown');
      expect(downtownZone).toBeDefined();
      expect(downtownZone!.center.x).toBeGreaterThan(300);
      expect(downtownZone!.center.x).toBeLessThan(500);
      expect(downtownZone!.center.y).toBeGreaterThan(200);
      expect(downtownZone!.center.y).toBeLessThan(400);
    });
  });

  describe('getZones', () => {
    it('should return created zones', () => {
      service.createZones({ width: 800, height: 600, numZones: 2 }, rng);
      const zones = service.getZones();
      expect(zones).toHaveLength(2);
      expect(zones[0].profile).toBeDefined();
    });
  });

  describe('findProfileForBuilding', () => {
    it('should return default profile when no zones exist', () => {
      const profile = service.findProfileForBuilding(new Vector2(400, 300));
      expect(profile).toBe(REGIONAL_PROFILES.residential);
    });

    it('should find profile when zones exist', () => {
      service.createZones({ width: 800, height: 600 }, rng);
      const profile = service.findProfileForBuilding(new Vector2(400, 300));
      expect(profile).toBeDefined();
    });
  });

  describe('assignProfiles', () => {
    it('should assign profiles to buildings', () => {
      service.createZones({ width: 800, height: 600 }, rng);
      const footprints: Vector2[][] = [
        [
          new Vector2(100, 100),
          new Vector2(200, 100),
          new Vector2(200, 200),
          new Vector2(100, 200),
        ],
        [
          new Vector2(300, 300),
          new Vector2(400, 300),
          new Vector2(400, 400),
          new Vector2(300, 400),
        ],
      ];
      const assignments = service.assignProfiles(footprints, rng, { width: 800, height: 600 });
      expect(assignments).toHaveLength(2);
      expect(assignments[0].profile).toBeDefined();
      expect(assignments[0].centroid).toBeDefined();
    });

    it('should not recreate zones when they exist', () => {
      service.createZones({ width: 800, height: 600, numZones: 2 }, rng);
      const firstZones = service.getZones();
      const footprints: Vector2[][] = [
        [
          new Vector2(100, 100),
          new Vector2(200, 100),
          new Vector2(200, 200),
          new Vector2(100, 200),
        ],
      ];
      service.assignProfiles(footprints, rng, { width: 800, height: 600 });
      expect(service.getZones()).toBe(firstZones);
    });
  });

  describe('applyProfile', () => {
    it('should generate height within profile range', () => {
      const { height } = service.applyProfile(REGIONAL_PROFILES.suburban, rng);
      expect(height).toBeGreaterThanOrEqual(8);
      expect(height).toBeLessThanOrEqual(15);
    });

    it('should pick roof type based on weights', () => {
      const { roofType } = service.applyProfile(REGIONAL_PROFILES.suburban, rng);
      const validTypes = ['flat', 'gabled', 'hipped', 'mansard'];
      expect(validTypes).toContain(roofType);
    });

    it('should work with different profiles', () => {
      const { height: h1 } = service.applyProfile(REGIONAL_PROFILES.downtown, rng);
      const { height: h2 } = service.applyProfile(REGIONAL_PROFILES.industrial, rng);
      expect(typeof h1).toBe('number');
      expect(typeof h2).toBe('number');
    });
  });
});
