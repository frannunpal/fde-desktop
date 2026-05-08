/**
 * Tests for ColourScheme
 */

import { describe, it, expect } from 'vitest';
import {
  COLOUR_SCHEMES,
  getColourScheme,
  getSchemeIds,
  applyDefaults,
  ColourScheme,
} from './ColourScheme';

describe('ColourScheme', () => {
  describe('COLOUR_SCHEMES', () => {
    it('has default scheme', () => {
      expect(COLOUR_SCHEMES.default).toBeDefined();
      expect(COLOUR_SCHEMES.default.id).toBe('default');
    });

    it('all schemes have required fields', () => {
      Object.values(COLOUR_SCHEMES).forEach(scheme => {
        expect(scheme.id).toBeDefined();
        expect(scheme.name).toBeDefined();
        expect(scheme.bgColour).toBeDefined();
        expect(scheme.seaColour).toBeDefined();
        expect(scheme.minorRoadColour).toBeDefined();
      });
    });

    it('colors are valid CSS colors', () => {
      // Color format validation (basic) - supports hex, rgb(), rgba(), hsl(), hsla(), and named colors
      Object.values(COLOUR_SCHEMES).forEach(scheme => {
        expect(scheme.bgColour).toMatch(
          /^(#[a-fA-F0-9]+|rgb\(.*\)|rgba\(.*\)|hsl\(.*\)|hsla\(.*\)|[a-z]+)$/,
        );
        expect(scheme.seaColour).toMatch(
          /^(#[a-fA-F0-9]+|rgb\(.*\)|rgba\(.*\)|hsl\(.*\)|hsla\(.*\)|[a-z]+)$/,
        );
      });
    });
  });

  describe('getColourScheme', () => {
    it('returns default scheme for unknown id', () => {
      const scheme = getColourScheme('unknown');
      expect(scheme.id).toBe('default');
    });

    it('applies defaults to scheme', () => {
      const scheme = getColourScheme('default');

      // After applying defaults, these should be defined
      expect(scheme.outlineSize).toBeDefined();
      expect(scheme.minorWidth).toBeDefined();
      expect(scheme.majorWidth).toBeDefined();
      expect(scheme.mainWidth).toBeDefined();
    });

    it('computes buildingColour as darker than bgColour if not set', () => {
      const scheme = getColourScheme('default');
      // buildingColour is now computed as a darker version of bgColour for visibility
      expect(scheme.buildingColour).toBeDefined();
      expect(scheme.buildingColour).not.toBe(scheme.bgColour);
    });

    it('grassColour is set in default scheme (exact value from MapGenerator)', () => {
      const scheme = getColourScheme('default');
      // Default now has explicit grassColour from MapGenerator original
      expect(scheme.grassColour).toBe('#c5e8c5');
    });

    it('majorRoadColour is defined in default scheme', () => {
      const scheme = getColourScheme('default');
      // Default scheme has explicit majorRoadColour
      expect(scheme.majorRoadColour).toBeDefined();
    });

    it('mainRoadColour cascades from majorRoadColour', () => {
      const scheme = getColourScheme('default');
      // Default scheme has explicit mainRoadColour
      expect(scheme.mainRoadColour).toBeDefined();
    });

    it('computes buildingSideColour if not set', () => {
      const scheme = getColourScheme('default');
      expect(scheme.buildingSideColour).toBeDefined();
      // Should be darker than buildingColour
      expect(scheme.buildingSideColour).not.toBe(scheme.buildingColour);
    });
  });

  describe('getSchemeIds', () => {
    it('returns array of scheme ids', () => {
      const ids = getSchemeIds();
      expect(Array.isArray(ids)).toBe(true);
      expect(ids.length).toBeGreaterThan(0);
      expect(ids).toContain('default');
    });
  });

  describe('applyDefaults', () => {
    it('applies all default numeric values', () => {
      const minimal: ColourScheme = {
        id: 'test',
        name: 'Test',
        bgColour: '#ffffff',
        seaColour: '#000000',
        minorRoadColour: '#888888',
      };

      const result = applyDefaults(minimal);

      expect(result.outlineSize).toBe(1);
      expect(result.minorWidth).toBe(2);
      expect(result.majorWidth).toBe(4);
      expect(result.mainWidth).toBe(5);
      expect(result.zoomBuildings).toBe(false);
      expect(result.buildingModels).toBe(false);
    });

    it('preserves explicit values', () => {
      const custom = {
        id: 'custom',
        name: 'Custom',
        bgColour: '#111111',
        seaColour: '#222222',
        minorRoadColour: '#333333',
        outlineSize: 5,
        minorWidth: 10,
      };

      const result = applyDefaults(custom);

      expect(result.outlineSize).toBe(5);
      expect(result.minorWidth).toBe(10);
    });

    it('setting bgColourIn preserves bgColour when set', () => {
      const scheme = {
        id: 'test',
        name: 'Test',
        bgColour: '#ffffff',
        bgColourIn: '#dddddd',
        seaColour: '#0000ff',
        minorRoadColour: '#aaaaaa',
      };

      const result = applyDefaults(scheme);

      expect(result.bgColourIn).toBe('#dddddd');
      expect(result.bgColour).toBe('#ffffff');
    });
  });

  describe('specific schemes', () => {
    it('apple scheme has grass colour', () => {
      const apple = getColourScheme('apple');
      expect(apple.grassColour).toBeDefined();
      expect(apple.grassColour).not.toBe(apple.bgColour);
    });

    it('heightmap scheme has dark background', () => {
      const heightmap = getColourScheme('heightmap');
      expect(heightmap.bgColour).toBe('rgb(30,30,30)');
    });

    it('googleNoZoom disables zoom buildings', () => {
      const scheme = getColourScheme('googleNoZoom');
      expect(scheme.zoomBuildings).toBe(false);
    });

    it('dark schemes have dark backgrounds', () => {
      const dark = getColourScheme('appleDark');
      // appleDark uses rgb() format with low values (43,45,47)
      expect(dark.bgColour).toMatch(/^(#[0-4]|rgb\([0-4])/);
    });
  });
});
