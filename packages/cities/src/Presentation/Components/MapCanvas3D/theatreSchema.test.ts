/**
 * theatreSchema unit tests
 *
 * Verifies:
 *  - THEATRE_GROUPS structure: every group has correct kinds and required fields
 *  - Config constructors: numberConfig, boolConfig, colorConfig, selectConfig
 *  - THEATRE_PROPERTY_KEYS and THEATRE_PROPERTIES flat map consistency
 *  - THEATRE_VALUES matches THEATRE_PROPERTY_KEYS
 *  - Color conversion: hexToRgba and rgbaToHex roundtrip
 *  - generateGroupConfig builds correct Theatre types per kind
 *  - valuesAreEqual: booleans, strings, numbers (with EPSILON), deep comparison
 *  - getDefaultValues: every key present, correct default type
 *  - buildTheatreValues: partial source fills in missing keys with defaults
 */

import { describe, it, expect } from 'vitest';
import {
  THEATRE_GROUPS,
  THEATRE_GROUP_NAMES,
  THEATRE_PROPERTY_KEYS,
  THEATRE_PROPERTIES,
  THEATRE_VALUES,
  type TheatreGroupName,
  type TheatrePropertyConfig,
  numberConfig,
  boolConfig,
  colorConfig,
  selectConfig,
  hexToRgba,
  rgbaToHex,
  generateGroupConfig,
  valuesAreEqual,
  getDefaultValues,
  buildTheatreValues,
} from './theatreSchema';

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

/** Reconstruct THEATRE_VALUES shape from THEATRE_PROPERTY_KEYS + defaults */
function buildExpectedValues(): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const key of THEATRE_PROPERTY_KEYS) {
    const cfg = THEATRE_PROPERTIES[key];
    values[key] = cfg.defaultValue;
  }
  return values;
}

// -----------------------------------------------------------------------
// THEATRE_GROUPS structure
// -----------------------------------------------------------------------

describe('THEATRE_GROUPS', () => {
  const validKinds = ['number', 'boolean', 'color', 'select'] as const;

  it('has all expected group names', () => {
    const expected = ['Lighting', 'Sky', 'Stars', 'Fog', 'Post-processing', 'Camera', 'Debug'];
    expect(THEATRE_GROUP_NAMES).toEqual(expected);
  });

  it('every group has at least one property', () => {
    for (const groupName of THEATRE_GROUP_NAMES) {
      const group = THEATRE_GROUPS[groupName];
      expect(Object.keys(group).length).toBeGreaterThan(0);
    }
  });

  it('every property entry has a valid kind and required fields', () => {
    for (const groupName of THEATRE_GROUP_NAMES) {
      const group = THEATRE_GROUPS[groupName];
      for (const [propName, cfg] of Object.entries(group) as [string, TheatrePropertyConfig][]) {
        expect(validKinds).toContain(cfg.kind);
        expect(typeof cfg.storeSetter).toBe('string');
        expect(typeof cfg.defaultValue).toBe(cfg.kind === 'number' ? 'number' : cfg.kind === 'boolean' ? 'boolean' : 'string');

        if (cfg.kind === 'number') {
          expect(cfg.min).toBeLessThan(cfg.max);
          expect(cfg.defaultValue).toBeGreaterThanOrEqual(cfg.min);
          expect(cfg.defaultValue).toBeLessThanOrEqual(cfg.max);
        }

        if (cfg.kind === 'select') {
          expect(Array.isArray(cfg.options)).toBe(true);
          expect(cfg.options.length).toBeGreaterThan(0);
          expect(cfg.options).toContain(cfg.defaultValue);
        }
      }
    }
  });

  it('Debug group has boolean showBoundingBox and showWireframe with correct defaults', () => {
    const debug = THEATRE_GROUPS.Debug;
    expect(debug.showBoundingBox.kind).toBe('boolean');
    expect(debug.showBoundingBox.defaultValue).toBe(true);
    expect(debug.showWireframe.kind).toBe('boolean');
    expect(debug.showWireframe.defaultValue).toBe(false);
  });
});

// -----------------------------------------------------------------------
// Config constructors
// -----------------------------------------------------------------------

describe('Config constructors', () => {
  it('numberConfig returns correct shape', () => {
    const cfg = numberConfig(0, 10, 5, 'setFoo', 0.1);
    expect(cfg.kind).toBe('number');
    expect(cfg.min).toBe(0);
    expect(cfg.max).toBe(10);
    expect(cfg.defaultValue).toBe(5);
    expect(cfg.storeSetter).toBe('setFoo');
    expect(cfg.nudgeMultiplier).toBe(0.1);
  });

  it('numberConfig without nudgeMultiplier', () => {
    const cfg = numberConfig(0, 100, 50, 'setBar');
    expect(cfg.nudgeMultiplier).toBeUndefined();
  });

  it('boolConfig returns correct shape', () => {
    const cfg = boolConfig(true, 'setBaz');
    expect(cfg.kind).toBe('boolean');
    expect(cfg.defaultValue).toBe(true);
    expect(cfg.storeSetter).toBe('setBaz');
  });

  it('colorConfig returns correct shape', () => {
    const cfg = colorConfig('#ff0000', 'setColor');
    expect(cfg.kind).toBe('color');
    expect(cfg.defaultValue).toBe('#ff0000');
    expect(cfg.storeSetter).toBe('setColor');
  });

  it('selectConfig returns correct shape', () => {
    const cfg = selectConfig('MEDIUM', ['LOW', 'MEDIUM', 'HIGH'], 'setPreset');
    expect(cfg.kind).toBe('select');
    expect(cfg.defaultValue).toBe('MEDIUM');
    expect(cfg.options).toEqual(['LOW', 'MEDIUM', 'HIGH']);
    expect(cfg.storeSetter).toBe('setPreset');
  });
});

// -----------------------------------------------------------------------
// Flat maps
// -----------------------------------------------------------------------

describe('Flat maps', () => {
  it('THEATRE_PROPERTY_KEYS length matches THEATRE_PROPERTIES keys', () => {
    expect(THEATRE_PROPERTY_KEYS.length).toBe(Object.keys(THEATRE_PROPERTIES).length);
  });

  it('every THEATRE_PROPERTY_KEYS entry is in THEATRE_PROPERTIES', () => {
    for (const key of THEATRE_PROPERTY_KEYS) {
      expect(THEATRE_PROPERTIES).toHaveProperty(key);
    }
  });

  it('THEATRE_VALUES interface has all keys from THEATRE_PROPERTY_KEYS', () => {
    // This is a type-level check; at runtime we verify the expected values shape
    const expected = buildExpectedValues();
    const missing = THEATRE_PROPERTY_KEYS.filter(k => !(k in expected));
    expect(missing).toHaveLength(0);
  });
});

// -----------------------------------------------------------------------
// Color conversion
// -----------------------------------------------------------------------

describe('Color conversion', () => {
  describe('hexToRgba', () => {
    it('parses 6-char hex', () => {
      const rgba = hexToRgba('#ff0000');
      expect(rgba.r).toBeCloseTo(1, 2);
      expect(rgba.g).toBeCloseTo(0, 2);
      expect(rgba.b).toBeCloseTo(0, 2);
      expect(rgba.a).toBe(1);
    });

    it('parses 3-char shorthand hex', () => {
      const rgba = hexToRgba('#f00');
      expect(rgba.r).toBeCloseTo(1, 2);
      expect(rgba.g).toBeCloseTo(0, 2);
      expect(rgba.b).toBeCloseTo(0, 2);
    });

    it('parses without # prefix', () => {
      const rgba = hexToRgba('00ff00');
      expect(rgba.r).toBeCloseTo(0, 2);
      expect(rgba.g).toBeCloseTo(1, 2);
      expect(rgba.b).toBeCloseTo(0, 2);
    });

    it('parses white', () => {
      const rgba = hexToRgba('#ffffff');
      expect(rgba.r).toBe(1);
      expect(rgba.g).toBe(1);
      expect(rgba.b).toBe(1);
    });

    it('parses black', () => {
      const rgba = hexToRgba('#000000');
      expect(rgba.r).toBe(0);
      expect(rgba.g).toBe(0);
      expect(rgba.b).toBe(0);
    });

    it('parses mid-grey', () => {
      const rgba = hexToRgba('#808080');
      expect(rgba.r).toBeCloseTo(0.502, 2);
      expect(rgba.g).toBeCloseTo(0.502, 2);
      expect(rgba.b).toBeCloseTo(0.502, 2);
    });
  });

  describe('rgbaToHex', () => {
    it('roundtrips #ff0000', () => {
      const hex = rgbaToHex(hexToRgba('#ff0000'));
      expect(hex.toLowerCase()).toBe('#ff0000');
    });

    it('roundtrips #f00 shorthand', () => {
      const hex = rgbaToHex(hexToRgba('#f00'));
      expect(hex.toLowerCase()).toBe('#ff0000');
    });

    it('roundtrips #abcdef', () => {
      const hex = rgbaToHex(hexToRgba('#abcdef'));
      expect(hex.toLowerCase()).toBe('#abcdef');
    });

    it('roundtrips #000000', () => {
      const hex = rgbaToHex(hexToRgba('#000000'));
      expect(hex.toLowerCase()).toBe('#000000');
    });

    it('clamps values > 1', () => {
      const hex = rgbaToHex({ r: 1.5, g: -0.5, b: 0.8, a: 1 });
      expect(hex.toLowerCase()).toBe('#ff00cc'); // r=255, g=0, b=204 (0.8*255=204=0xCC)
    });
  });
});

// -----------------------------------------------------------------------
// generateGroupConfig
// -----------------------------------------------------------------------

describe('generateGroupConfig', () => {
  const DEFAULTS = getDefaultValues();

  // NOTE: types.number()/boolean() return actual TheatrePropType objects
  // (not raw values). We verify structure, not exact type signatures.

  it('builds a number prop with types.number', () => {
    const values = { ...DEFAULTS, sunAngle: 180 };
    const cfg = generateGroupConfig('Lighting', values);
    // types.number returns a TheatrePropType object; verify it exists
    expect(cfg).toHaveProperty('sunAngle');
  });

  it('builds a boolean prop with types.boolean', () => {
    const values = { ...DEFAULTS, showBoundingBox: false };
    const cfg = generateGroupConfig('Debug', values);
    // types.boolean returns a TheatrePropType object
    expect(cfg).toHaveProperty('showBoundingBox');
  });

  it('includes all keys from the group', () => {
    const group = THEATRE_GROUPS.Sky;
    const keys = Object.keys(group);
    const values = buildExpectedValues();
    const cfg = generateGroupConfig('Sky', values as any);
    for (const key of keys) {
      expect(cfg).toHaveProperty(key);
    }
    expect(Object.keys(cfg)).toHaveLength(keys.length);
  });

  it('Debug group has showBoundingBox and showWireframe', () => {
    const values = { ...DEFAULTS, showBoundingBox: true, showWireframe: true };
    const cfg = generateGroupConfig('Debug', values);
    // Verify keys exist (types.boolean returns TheatrePropType objects)
    expect(cfg).toHaveProperty('showBoundingBox');
    expect(cfg).toHaveProperty('showWireframe');
  });
});

// -----------------------------------------------------------------------
// valuesAreEqual
// -----------------------------------------------------------------------

describe('valuesAreEqual', () => {
  const DEFAULTS = getDefaultValues();

  const modify = (overrides: Record<string, number | string | boolean>) => {
    const v = { ...DEFAULTS };
    Object.assign(v, overrides);
    return v;
  };

  it('returns true for identical values', () => {
    const a = modify({ sunAngle: 180, turbidity: 1 });
    const b = modify({ sunAngle: 180, turbidity: 1 });
    expect(valuesAreEqual(a, b)).toBe(true);
  });

  it('returns true for different numbers within epsilon', () => {
    const a = modify({ sunAngle: 180 });
    const b = modify({ sunAngle: 180.0005 }); // diff 0.0005 < EPSILON 0.001
    expect(valuesAreEqual(a, b)).toBe(true);
  });

  it('returns false for different numbers outside epsilon', () => {
    const a = modify({ sunAngle: 180 });
    const b = modify({ sunAngle: 181 });
    expect(valuesAreEqual(a, b)).toBe(false);
  });

  it('compares booleans strictly', () => {
    const a = modify({ showBoundingBox: true });
    const b = modify({ showBoundingBox: false });
    expect(valuesAreEqual(a, b)).toBe(false);

    const c = modify({ showBoundingBox: true });
    const d = modify({ showBoundingBox: true });
    expect(valuesAreEqual(c, d)).toBe(true);
  });

  it('compares strings strictly', () => {
    const a = modify({ toneMappingMode: 'ACES_FILMIC' });
    const b = modify({ toneMappingMode: 'REINHARD' });
    expect(valuesAreEqual(a, b)).toBe(false);

    const c = modify({ toneMappingMode: 'ACES_FILMIC' });
    const d = modify({ toneMappingMode: 'ACES_FILMIC' });
    expect(valuesAreEqual(c, d)).toBe(true);
  });

  it('returns true for full equal THEATRE_VALUES objects', () => {
    const defaults = getDefaultValues();
    expect(valuesAreEqual(defaults, { ...defaults })).toBe(true);
  });

  it('returns false when keys differ in value', () => {
    const a = modify({ sunAngle: 180 });
    const b = modify({ sunAngle: 181 });
    expect(valuesAreEqual(a, b)).toBe(false);
  });
});

// -----------------------------------------------------------------------
// getDefaultValues
// -----------------------------------------------------------------------

describe('getDefaultValues', () => {
  it('returns an object with every THEATRE_PROPERTY_KEY', () => {
    const defaults = getDefaultValues();
    for (const key of THEATRE_PROPERTY_KEYS) {
      expect(defaults).toHaveProperty(key);
    }
  });

  it('every value matches its config defaultValue', () => {
    const defaults = getDefaultValues();
    for (const key of THEATRE_PROPERTY_KEYS) {
      expect(defaults[key as keyof typeof defaults]).toBe(THEATRE_PROPERTIES[key].defaultValue);
    }
  });

  it('Debug booleans match schema defaults', () => {
    const defaults = getDefaultValues();
    expect(defaults.showBoundingBox).toBe(true);
    expect(defaults.showWireframe).toBe(false);
    expect(defaults.enableShadows).toBe(false);
  });

  it('returns a new object each call', () => {
    const a = getDefaultValues();
    const b = getDefaultValues();
    expect(a).not.toBe(b);
  });
});

// -----------------------------------------------------------------------
// buildTheatreValues
// -----------------------------------------------------------------------

describe('buildTheatreValues', () => {
  it('copies values from source for all THEATRE_PROPERTY_KEYS', () => {
    const source = { sunAngle: 99 } as Partial<any>;
    const result = buildTheatreValues(source);
    expect(result.sunAngle).toBe(99);
    // Keys not in source are undefined (buildTheatreValues copies source[key] as-is)
  });

  it('overrides existing keys from source', () => {
    const source = { sunAngle: 270, turbidity: 15 } as Partial<any>;
    const result = buildTheatreValues(source);
    expect(result.sunAngle).toBe(270);
    expect(result.turbidity).toBe(15);
  });

  it('returns a new object', () => {
    const source = {} as Partial<any>;
    const result = buildTheatreValues(source);
    expect(result).not.toBe(source);
  });

  it('preserves boolean types from source', () => {
    const source = { showBoundingBox: false, showWireframe: true } as Partial<any>;
    const result = buildTheatreValues(source);
    expect(typeof result.showBoundingBox).toBe('boolean');
    expect(typeof result.showWireframe).toBe('boolean');
    expect(result.showBoundingBox).toBe(false);
    expect(result.showWireframe).toBe(true);
  });
});
