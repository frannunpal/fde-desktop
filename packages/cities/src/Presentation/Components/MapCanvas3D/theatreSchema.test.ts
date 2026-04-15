import { describe, it, expect } from 'vitest';
import {
  THEATRE_PROPERTIES,
  getTheatrePropertyKeys,
  generateTheatreObjectConfig,
  valuesAreEqual,
  getDefaultValues,
  type TheatreValues,
} from './theatreSchema';

describe('theatreSchema', () => {
  describe('THEATRE_PROPERTIES', () => {
    it('defines all expected properties', () => {
      const keys = Object.keys(THEATRE_PROPERTIES);
      expect(keys).toContain('sunAngle');
      expect(keys).toContain('sunElevation');
      expect(keys).toContain('ambientIntensity');
      expect(keys).toContain('directionalIntensity');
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
  });

  describe('getTheatrePropertyKeys', () => {
    it('returns all property keys', () => {
      const keys = getTheatrePropertyKeys();
      expect(keys).toEqual([
        'sunAngle',
        'sunElevation',
        'ambientIntensity',
        'directionalIntensity',
      ]);
    });
  });

  describe('generateTheatreObjectConfig', () => {
    it('creates config for all properties', () => {
      const values: TheatreValues = {
        sunAngle: 180,
        sunElevation: 30,
        ambientIntensity: 0.5,
        directionalIntensity: 1.0,
      };
      const config = generateTheatreObjectConfig(values);

      expect(config).toHaveProperty('sunAngle');
      expect(config).toHaveProperty('sunElevation');
      expect(config).toHaveProperty('ambientIntensity');
      expect(config).toHaveProperty('directionalIntensity');
    });
  });

  describe('valuesAreEqual', () => {
    it('returns true for identical values', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns true for values within 0.01 tolerance', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 225.009,
        sunElevation: 45.009,
        ambientIntensity: 0.609,
        directionalIntensity: 0.809,
      };
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns false for values exceeding tolerance', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 226,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false when sunElevation differs', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 225,
        sunElevation: 50,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false when ambientIntensity differs', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 1.0,
        directionalIntensity: 0.8,
      };
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false when directionalIntensity differs', () => {
      const a: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
      };
      const b: TheatreValues = {
        sunAngle: 225,
        sunElevation: 45,
        ambientIntensity: 0.6,
        directionalIntensity: 1.2,
      };
      expect(valuesAreEqual(a, b)).toBe(false);
    });
  });

  describe('getDefaultValues', () => {
    it('returns values matching THEATRE_PROPERTIES defaults', () => {
      const defaults = getDefaultValues();

      expect(defaults.sunAngle).toBe(THEATRE_PROPERTIES.sunAngle.defaultValue);
      expect(defaults.sunElevation).toBe(THEATRE_PROPERTIES.sunElevation.defaultValue);
      expect(defaults.ambientIntensity).toBe(THEATRE_PROPERTIES.ambientIntensity.defaultValue);
      expect(defaults.directionalIntensity).toBe(
        THEATRE_PROPERTIES.directionalIntensity.defaultValue,
      );
    });

    it('matches citiesStore defaults', () => {
      const defaults = getDefaultValues();

      expect(defaults.sunAngle).toBe(225);
      expect(defaults.sunElevation).toBe(45);
      expect(defaults.ambientIntensity).toBe(0.6);
      expect(defaults.directionalIntensity).toBe(0.8);
    });
  });
});
