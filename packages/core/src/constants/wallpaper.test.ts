import { describe, it, expect } from 'vitest';
import { DEFAULT_WALLPAPER_URL, DEFAULT_GRADIENT_CSS, NOISE_OPACITY_DEFAULT } from './wallpaper';
import { buildGradientCSS } from '../utils/gradient';
import {
  findDefaultPreset,
  SUNSET_CONFIG,
} from '../components/Shared/GradientPicker/gradientPresets';

describe('wallpaper constants', () => {
  describe('DEFAULT_WALLPAPER_URL', () => {
    it('should be a string', () => {
      expect(typeof DEFAULT_WALLPAPER_URL).toBe('string');
    });

    it('should not be empty', () => {
      expect(DEFAULT_WALLPAPER_URL.length).toBeGreaterThan(0);
    });

    it('should be a valid asset URL (starts with / or is a data URL or blob URL)', () => {
      expect(
        DEFAULT_WALLPAPER_URL.startsWith('/') ||
          DEFAULT_WALLPAPER_URL.startsWith('data:') ||
          DEFAULT_WALLPAPER_URL.startsWith('blob:'),
      ).toBe(true);
    });
  });

  describe('DEFAULT_GRADIENT_CSS', () => {
    it('should be a CSS gradient string', () => {
      expect(DEFAULT_GRADIENT_CSS).toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    });

    it('should match the default preset (Ice) built gradient with addNoise', () => {
      const defaultPreset = findDefaultPreset()?.config;
      const expectedConfig = {
        ...defaultPreset,
        addNoise: true,
        noiseOpacity: NOISE_OPACITY_DEFAULT,
      } as Parameters<typeof buildGradientCSS>[0];
      const expected = buildGradientCSS(expectedConfig);
      expect(DEFAULT_GRADIENT_CSS).toBe(expected);
    });

    it('should be a radial gradient (Ice preset)', () => {
      expect(DEFAULT_GRADIENT_CSS).toContain('radial-gradient');
    });

    it('should have the correct colors from Ice preset', () => {
      expect(DEFAULT_GRADIENT_CSS).toContain('#e0f7fa');
      expect(DEFAULT_GRADIENT_CSS).toContain('#01579b');
    });

    it('should include noise (data URL)', () => {
      // Skip in non-browser environments where document is not defined
      if (typeof document !== 'undefined') {
        expect(DEFAULT_GRADIENT_CSS).toContain('data:image/png');
      }
    });
  });
});
