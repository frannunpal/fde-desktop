import { describe, it, expect } from 'vitest';
import {
  THEATRE_PROPERTIES,
  getTheatrePropertyKeys,
  generateTheatreObjectConfig,
  valuesAreEqual,
  getDefaultValues,
} from './theatreSchema';
import {
  DEFAULT_Z_LEVELS,
  DEFAULT_ROAD_WIDTHS,
  DEFAULT_MATERIAL_PROPS,
  DEFAULT_ENVIRONMENT_PRESET_INDEX,
} from '../../../Shared/Constants';

// All keys in insertion order — update when adding new properties
// Order must match THEATRE_GROUPS insertion order in theatreSchema.ts
const ALL_KEYS = [
  // Lighting
  'sunAngle',
  'sunElevation',
  'ambientIntensity',
  'directionalIntensity',
  // Sky
  'skyTurbidity',
  'skyRayleigh',
  'skyMieCoefficient',
  'skyMieDirectionalG',
  // Z Layers
  'zGround',
  'zParks',
  'zSea',
  'zRiver',
  'zMinorRoads',
  'zMajorRoads',
  'zMainRoads',
  'zBuildingsOffset',
  // Roads
  'roadWidthMain',
  'roadWidthMajor',
  'roadWidthMinor',
  // Materials
  'buildingRoughness',
  'buildingMetalness',
  'seaRoughness',
  'seaMetalness',
  'parksRoughness',
  'parksMetalness',
  'riverRoughness',
  'riverMetalness',
  'roadRoughness',
  'roadMetalness',
  // Camera
  'cameraFov',
  'cameraNear',
  'cameraFar',
  'orbitMinDistance',
  'orbitMaxDistance',
  // Environment
  'environmentPresetIndex',
  // Post-processing
  'fogDensity',
  'fogColorR',
  'fogColorG',
  'fogColorB',
  'toneMappingExposure',
  'vignetteIntensity',
  'vignetteOffset',
  // Debug
  'showBoundingBox',
  'showWireframe',
] as const;

describe('theatreSchema', () => {
  describe('THEATRE_PROPERTIES', () => {
    it('defines all expected properties', () => {
      const keys = Object.keys(THEATRE_PROPERTIES);
      expect(keys).toContain('sunAngle');
      expect(keys).toContain('zGround');
      expect(keys).toContain('roadWidthMain');
      expect(keys).toContain('buildingRoughness');
      expect(keys).toContain('environmentPresetIndex');
      expect(keys).toContain('skyTurbidity');
      expect(keys).toContain('cameraFov');
      expect(keys).toContain('fogDensity');
      expect(keys).toContain('vignetteOffset');
    });

    it('each property has min, max, defaultValue, and storeSetter', () => {
      for (const key of getTheatrePropertyKeys()) {
        const prop = THEATRE_PROPERTIES[key];
        expect(typeof prop.min).toBe('number');
        expect(typeof prop.max).toBe('number');
        expect(typeof prop.defaultValue).toBe('number');
        expect(typeof prop.storeSetter).toBe('string');
      }
    });

    it('has correct total property count', () => {
      expect(Object.keys(THEATRE_PROPERTIES).length).toBe(ALL_KEYS.length);
    });
  });

  describe('getTheatrePropertyKeys', () => {
    it('returns all property keys in insertion order', () => {
      const keys = getTheatrePropertyKeys();
      expect(keys).toEqual(ALL_KEYS);
    });
  });

  describe('generateTheatreObjectConfig', () => {
    it('creates config entries for all properties', () => {
      const defaults = getDefaultValues();
      const config = generateTheatreObjectConfig(defaults);

      for (const key of ALL_KEYS) {
        expect(config).toHaveProperty(key);
      }
    });
  });

  describe('valuesAreEqual', () => {
    it('returns true for identical default values', () => {
      const a = getDefaultValues();
      const b = getDefaultValues();
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns true for values within 0.001 EPSILON', () => {
      const a = getDefaultValues();
      const b = { ...getDefaultValues(), sunAngle: a.sunAngle + 0.0009 };
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns false for values at or above 0.001 EPSILON', () => {
      const a = getDefaultValues();
      const b = { ...getDefaultValues(), sunAngle: a.sunAngle + 0.001 };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false when sunElevation differs', () => {
      const a = getDefaultValues();
      const b = { ...getDefaultValues(), sunElevation: a.sunElevation + 5 };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false when a Z layer differs', () => {
      const a = getDefaultValues();
      const b = { ...getDefaultValues(), zGround: a.zGround + 1 };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('detects small skyMieCoefficient change (range 0–0.1, EPSILON=0.001)', () => {
      const a = getDefaultValues();
      const b = { ...getDefaultValues(), skyMieCoefficient: a.skyMieCoefficient + 0.002 };
      expect(valuesAreEqual(a, b)).toBe(false);
    });
  });

  describe('getDefaultValues', () => {
    it('returns values matching THEATRE_PROPERTIES defaults', () => {
      const defaults = getDefaultValues();
      for (const key of getTheatrePropertyKeys()) {
        expect(defaults[key]).toBe(THEATRE_PROPERTIES[key].defaultValue);
      }
    });

    it('lighting defaults match store defaults', () => {
      const defaults = getDefaultValues();
      expect(defaults.sunAngle).toBe(225);
      expect(defaults.sunElevation).toBe(45);
      expect(defaults.ambientIntensity).toBe(0.6);
      expect(defaults.directionalIntensity).toBe(0.8);
    });

    it('Z layer defaults match DEFAULT_Z_LEVELS', () => {
      const defaults = getDefaultValues();
      expect(defaults.zGround).toBe(DEFAULT_Z_LEVELS.ground);
      expect(defaults.zParks).toBe(DEFAULT_Z_LEVELS.parks);
      expect(defaults.zSea).toBe(DEFAULT_Z_LEVELS.sea);
      expect(defaults.zRiver).toBe(DEFAULT_Z_LEVELS.river);
      expect(defaults.zMinorRoads).toBe(DEFAULT_Z_LEVELS.minorRoads);
      expect(defaults.zMajorRoads).toBe(DEFAULT_Z_LEVELS.majorRoads);
      expect(defaults.zMainRoads).toBe(DEFAULT_Z_LEVELS.mainRoads);
      expect(defaults.zBuildingsOffset).toBe(DEFAULT_Z_LEVELS.buildingsOffset);
    });

    it('road width defaults match DEFAULT_ROAD_WIDTHS', () => {
      const defaults = getDefaultValues();
      expect(defaults.roadWidthMain).toBe(DEFAULT_ROAD_WIDTHS.main);
      expect(defaults.roadWidthMajor).toBe(DEFAULT_ROAD_WIDTHS.major);
      expect(defaults.roadWidthMinor).toBe(DEFAULT_ROAD_WIDTHS.minor);
    });

    it('material defaults match DEFAULT_MATERIAL_PROPS', () => {
      const defaults = getDefaultValues();
      expect(defaults.buildingRoughness).toBe(DEFAULT_MATERIAL_PROPS.buildingRoughness);
      expect(defaults.buildingMetalness).toBe(DEFAULT_MATERIAL_PROPS.buildingMetalness);
      expect(defaults.seaRoughness).toBe(DEFAULT_MATERIAL_PROPS.seaRoughness);
      expect(defaults.roadRoughness).toBe(DEFAULT_MATERIAL_PROPS.roadRoughness);
    });

    it('environment preset index matches DEFAULT_ENVIRONMENT_PRESET_INDEX', () => {
      const defaults = getDefaultValues();
      expect(defaults.environmentPresetIndex).toBe(DEFAULT_ENVIRONMENT_PRESET_INDEX);
    });
  });
});
