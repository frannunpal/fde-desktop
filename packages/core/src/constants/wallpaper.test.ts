import { describe, it, expect } from 'vitest';
import { DEFAULT_WALLPAPER_URL, DEFAULT_GRADIENT_CSS } from './wallpaper';
import { buildGradientCSS } from '../utils/gradient';
import { SUNSET_CONFIG } from '../components/Shared/GradientPicker/gradientPresets';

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

    it('should match the SUNSET_CONFIG built gradient', () => {
      const expected = buildGradientCSS(SUNSET_CONFIG);
      expect(DEFAULT_GRADIENT_CSS).toBe(expected);
    });

    it('should have the correct angle from SUNSET_CONFIG', () => {
      expect(DEFAULT_GRADIENT_CSS).toContain('135deg');
    });

    it('should have the correct colors', () => {
      expect(DEFAULT_GRADIENT_CSS).toContain('#667eea');
      expect(DEFAULT_GRADIENT_CSS).toContain('#764ba2');
    });

    it('should start with linear-gradient', () => {
      expect(DEFAULT_GRADIENT_CSS.startsWith('linear-gradient')).toBe(true);
    });
  });
});
