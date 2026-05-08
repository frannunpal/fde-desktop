import { describe, it, expect } from 'vitest';
import {
  THEATRE_GROUPS,
  THEATRE_GROUP_NAMES,
  THEATRE_PROPERTIES,
  THEATRE_PROPERTY_KEYS,
  getTheatrePropertyKeys,
  getDefaultValues,
  buildTheatreValues,
  valuesAreEqual,
  numberConfig,
  boolConfig,
  colorConfig,
  selectConfig,
  type TheatreValues,
} from './theatreSchema';

describe('theatreSchema', () => {
  // ==========================================================================
  // THEATRE_GROUPS structure
  // ==========================================================================

  describe('THEATRE_GROUPS', () => {
    it('has all 8 groups', () => {
      expect(THEATRE_GROUP_NAMES).toHaveLength(8);
      expect(THEATRE_GROUP_NAMES).toContain('Lighting');
      expect(THEATRE_GROUP_NAMES).toContain('Sky');
      expect(THEATRE_GROUP_NAMES).toContain('Fog');
      expect(THEATRE_GROUP_NAMES).toContain('Scene');
      expect(THEATRE_GROUP_NAMES).toContain('Post-processing');
      expect(THEATRE_GROUP_NAMES).toContain('Camera');
      expect(THEATRE_GROUP_NAMES).toContain('Atmosphere');
      expect(THEATRE_GROUP_NAMES).toContain('Debug');
    });

    it('each group has at least one property', () => {
      for (const groupName of THEATRE_GROUP_NAMES) {
        const group = THEATRE_GROUPS[groupName];
        expect(Object.keys(group)).toBeTruthy();
        expect(Object.keys(group).length).toBeGreaterThan(0);
      }
    });

    it('all property storeSetters are unique across all groups', () => {
      const setters = THEATRE_PROPERTY_KEYS.map(key => {
        const cfg = THEATRE_PROPERTIES[key];
        return cfg.storeSetter;
      });
      const uniqueSetters = new Set(setters);
      expect(uniqueSetters.size).toBe(setters.length);
    });

    it('each group property has a valid config kind', () => {
      for (const groupName of THEATRE_GROUP_NAMES) {
        const group = THEATRE_GROUPS[groupName];
        for (const [_propKey, cfg] of Object.entries(group)) {
          expect(['number', 'boolean', 'color', 'select']).toContain(cfg.kind);
        }
      }
    });
  });

  // ==========================================================================
  // Number config
  // ==========================================================================

  describe('numberConfig', () => {
    it('creates a valid number config', () => {
      const cfg = numberConfig(0, 100, 50, 'setFoo');
      expect(cfg.kind).toBe('number');
      expect(cfg.min).toBe(0);
      expect(cfg.max).toBe(100);
      expect(cfg.defaultValue).toBe(50);
      expect(cfg.storeSetter).toBe('setFoo');
    });

    it('accepts optional nudgeMultiplier', () => {
      const cfg = numberConfig(0, 100, 50, 'setFoo', 0.1);
      expect(cfg.nudgeMultiplier).toBe(0.1);
    });
  });

  // ==========================================================================
  // Boolean config
  // ==========================================================================

  describe('boolConfig', () => {
    it('creates a valid boolean config', () => {
      const cfg = boolConfig(true, 'setBar');
      expect(cfg.kind).toBe('boolean');
      expect(cfg.defaultValue).toBe(true);
      expect(cfg.storeSetter).toBe('setBar');
    });
  });

  // ==========================================================================
  // Color config
  // ==========================================================================

  describe('colorConfig', () => {
    it('creates a valid color config', () => {
      const cfg = colorConfig('#ff0000', 'setColor');
      expect(cfg.kind).toBe('color');
      expect(cfg.defaultValue).toBe('#ff0000');
      expect(cfg.storeSetter).toBe('setColor');
    });
  });

  // ==========================================================================
  // Select config
  // ==========================================================================

  describe('selectConfig', () => {
    it('creates a valid select config', () => {
      const cfg = selectConfig('foo', ['foo', 'bar', 'baz'], 'setSelect');
      expect(cfg.kind).toBe('select');
      expect(cfg.defaultValue).toBe('foo');
      expect(cfg.options).toEqual(['foo', 'bar', 'baz']);
      expect(cfg.storeSetter).toBe('setSelect');
    });
  });

  // ==========================================================================
  // getTheatrePropertyKeys
  // ==========================================================================

  describe('getTheatrePropertyKeys()', () => {
    it('returns an array', () => {
      expect(Array.isArray(getTheatrePropertyKeys())).toBe(true);
    });

    it('returns the same keys as THEATRE_PROPERTY_KEYS', () => {
      expect(getTheatrePropertyKeys()).toEqual(THEATRE_PROPERTY_KEYS);
    });

    it('includes all property keys from all groups', () => {
      const allKeys = new Set(THEATRE_PROPERTY_KEYS);
      for (const groupName of THEATRE_GROUP_NAMES) {
        const group = THEATRE_GROUPS[groupName];
        for (const key of Object.keys(group)) {
          expect(allKeys.has(key)).toBe(true);
        }
      }
    });
  });

  // ==========================================================================
  // getDefaultValues
  // ==========================================================================

  describe('getDefaultValues()', () => {
    it('returns a plain object', () => {
      const defaults = getDefaultValues();
      expect(defaults).toBeTruthy();
      expect(typeof defaults).toBe('object');
    });

    it('has a value for every property key', () => {
      const defaults = getDefaultValues();
      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(defaults).toHaveProperty(key);
      }
    });

    it('default values match their config defaultValue', () => {
      for (const key of THEATRE_PROPERTY_KEYS) {
        const cfg = THEATRE_PROPERTIES[key];
        const defaults = getDefaultValues();
        expect(defaults[key as keyof TheatreValues]).toBe(cfg.defaultValue);
      }
    });

    it('lighting defaults are in expected ranges', () => {
      const d = getDefaultValues();
      expect(d.sunAngle).toBe(225);
      expect(d.sunElevation).toBe(45);
      expect(d.ambientIntensity).toBe(0.6);
      expect(d.directionalIntensity).toBe(0.8);
    });

    it('atmosphere defaults are in expected ranges', () => {
      const d = getDefaultValues();
      expect(d.turbidity).toBe(1);
      expect(d.rayleigh).toBe(0.5);
      expect(d.mieCoefficient).toBe(0.005);
      expect(d.terrainExaggeration).toBe(1.2);
    });

    it('scene booleans default to true', () => {
      const d = getDefaultValues();
      expect(d.buildingsEnabled).toBe(true);
      expect(d.roadsEnabled).toBe(true);
      expect(d.parksEnabled).toBe(true);
      expect(d.riverEnabled).toBe(true);
      expect(d.seaEnabled).toBe(true);
    });
  });

  // ==========================================================================
  // buildTheatreValues
  // ==========================================================================

  describe('buildTheatreValues()', () => {
    it('returns a TheatreValues object', () => {
      const result = buildTheatreValues({});
      expect(result).toBeTruthy();
    });

    it('fills in all keys from THEATRE_PROPERTY_KEYS', () => {
      const result = buildTheatreValues({});
      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(result).toHaveProperty(key);
      }
    });

    it('uses source values when provided', () => {
      const source = { sunAngle: 90, sunElevation: 60 };
      const result = buildTheatreValues(source);
      expect(result.sunAngle).toBe(90);
      expect(result.sunElevation).toBe(60);
    });

    it('fills in defaults for missing source values', () => {
      const source = {};
      const defaults = getDefaultValues();
      const result = buildTheatreValues(source);
      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(result[key as keyof TheatreValues]).toBe(defaults[key as keyof TheatreValues]);
      }
    });

    it('does not include extra keys from source', () => {
      const source = { sunAngle: 90, unknownProp: 999 } as Record<string, unknown>;
      const result = buildTheatreValues(source);
      expect((result as Record<string, unknown>).unknownProp).toBeUndefined();
    });

    it('overrides defaults with partial source', () => {
      const source = { buildingsEnabled: false, mapStyle: 'openfree' } as Record<string, unknown>;
      const result = buildTheatreValues(source);
      expect(result.buildingsEnabled).toBe(false);
      expect(result.turbidity).toBe(getDefaultValues().turbidity); // still default
    });
  });

  // ==========================================================================
  // valuesAreEqual
  // ==========================================================================

  describe('valuesAreEqual()', () => {
    it('returns true for identical values', () => {
      const defaults = getDefaultValues();
      expect(valuesAreEqual(defaults, defaults)).toBe(true);
    });

    it('returns true for equal numbers within epsilon', () => {
      const a: TheatreValues = { ...getDefaultValues(), sunAngle: 50 } as TheatreValues;
      const b: TheatreValues = { ...getDefaultValues(), sunAngle: 50.0004 } as TheatreValues;
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns false for numbers differing by more than epsilon', () => {
      const a: TheatreValues = { ...getDefaultValues(), sunAngle: 50 } as TheatreValues;
      const b: TheatreValues = { ...getDefaultValues(), sunAngle: 55 } as TheatreValues;
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns false for different booleans', () => {
      const a: TheatreValues = { ...getDefaultValues(), buildingsEnabled: true } as TheatreValues;
      const b: TheatreValues = { ...getDefaultValues(), buildingsEnabled: false } as TheatreValues;
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('returns true for equal booleans', () => {
      const a: TheatreValues = { ...getDefaultValues(), seaEnabled: false } as TheatreValues;
      const b: TheatreValues = { ...getDefaultValues(), seaEnabled: false } as TheatreValues;
      expect(valuesAreEqual(a, b)).toBe(true);
    });

    it('returns false for different string values', () => {
      const a: TheatreValues = {
        ...getDefaultValues(),
        mapStyle: 'openfree',
      } as unknown as TheatreValues;
      const b: TheatreValues = {
        ...getDefaultValues(),
        mapStyle: 'mapbox_dark',
      } as unknown as TheatreValues;
      expect(valuesAreEqual(a, b)).toBe(false);
    });

    it('detects a single field difference', () => {
      const defaults = getDefaultValues();
      const modified = { ...getDefaultValues(), camPitch: 60 } as TheatreValues;
      expect(valuesAreEqual(defaults, modified)).toBe(false);
    });
  });

  // ==========================================================================
  // THEATRE_PROPERTIES flat map
  // ==========================================================================

  describe('THEATRE_PROPERTIES', () => {
    it('has the same keys as THEATRE_PROPERTY_KEYS', () => {
      const propKeys = new Set(Object.keys(THEATRE_PROPERTIES));
      for (const k of THEATRE_PROPERTY_KEYS) {
        expect(propKeys.has(k)).toBe(true);
      }
    });

    it('each property config has a storeSetter function name', () => {
      for (const [, cfg] of Object.entries(THEATRE_PROPERTIES)) {
        expect(typeof cfg.storeSetter).toBe('string');
        expect(cfg.storeSetter.length).toBeGreaterThan(0);
      }
    });

    it('number configs have min < max', () => {
      for (const [, cfg] of Object.entries(THEATRE_PROPERTIES)) {
        if (cfg.kind === 'number') {
          expect(cfg.min).toBeLessThan(cfg.max);
          expect(cfg.defaultValue).toBeGreaterThanOrEqual(cfg.min);
          expect(cfg.defaultValue).toBeLessThanOrEqual(cfg.max);
        }
      }
    });

    it('select configs have at least one option', () => {
      for (const [, cfg] of Object.entries(THEATRE_PROPERTIES)) {
        if (cfg.kind === 'select') {
          expect(cfg.options.length).toBeGreaterThan(0);
          expect(cfg.options).toContain(cfg.defaultValue);
        }
      }
    });
  });

  // ==========================================================================
  // THEATRE_PROPERTY_KEYS
  // ==========================================================================

  describe('THEATRE_PROPERTY_KEYS', () => {
    it('is an array of strings', () => {
      expect(Array.isArray(THEATRE_PROPERTY_KEYS)).toBe(true);
      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(typeof key).toBe('string');
      }
    });

    it('has no duplicates', () => {
      const unique = new Set(THEATRE_PROPERTY_KEYS);
      expect(unique.size).toBe(THEATRE_PROPERTY_KEYS.length);
    });

    it('total property count is reasonable', () => {
      // 8 groups with an average ~5 properties = ~40 expected
      expect(THEATRE_PROPERTY_KEYS.length).toBeGreaterThan(30);
      expect(THEATRE_PROPERTY_KEYS.length).toBeLessThan(60);
    });
  });

  // ==========================================================================
  // THEATRE_GROUP_NAMES
  // ==========================================================================

  describe('THEATRE_GROUP_NAMES', () => {
    it('is an array of unique strings', () => {
      const unique = new Set(THEATRE_GROUP_NAMES);
      expect(unique.size).toBe(THEATRE_GROUP_NAMES.length);
    });

    it('every group name exists in THEATRE_GROUPS', () => {
      for (const name of THEATRE_GROUP_NAMES) {
        expect(THEATRE_GROUPS[name]).toBeTruthy();
      }
    });
  });
});
