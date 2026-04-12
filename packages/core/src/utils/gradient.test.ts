import { describe, it, expect } from 'vitest';
import {
  buildGradientCSS,
  parseGradientCSS,
  validateGradientConfig,
  getWallpaperBackgroundStyle,
  isCSSGradient,
  type GradientConfig,
} from './gradient';
import { getPresets, SUNSET_CONFIG } from '../components/Shared/GradientPicker/gradientPresets';

describe('isCSSGradient', () => {
  it('returns true for linear-gradient', () => {
    expect(isCSSGradient('linear-gradient(135deg, #fff 0%, #000 100%)')).toBe(true);
  });

  it('returns true for radial-gradient', () => {
    expect(isCSSGradient('radial-gradient(circle, #fff 0%, #000 100%)')).toBe(true);
  });

  it('returns true for conic-gradient', () => {
    expect(isCSSGradient('conic-gradient(#fff 0%, #000 100%)')).toBe(true);
  });

  it('returns false for regular URLs', () => {
    expect(isCSSGradient('https://example.com/img.jpg')).toBe(false);
  });

  it('returns false for idb:// URLs', () => {
    expect(isCSSGradient('idb://abc123')).toBe(false);
  });
});

describe('SUNSET_CONFIG', () => {
  it('matches the first preset config', () => {
    const presets = getPresets();
    expect(SUNSET_CONFIG).toEqual(presets[0].config);
  });
});

describe('buildGradientCSS', () => {
  it('builds a linear gradient', () => {
    const config: GradientConfig = {
      type: 'linear',
      angle: 135,
      colors: [
        { color: '#667eea', position: 0 },
        { color: '#764ba2', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('linear-gradient(135deg, #667eea 0%, #764ba2 100%)');
  });

  it('builds a radial gradient', () => {
    const config: GradientConfig = {
      type: 'radial',
      radialShape: 'circle',
      colors: [
        { color: '#333', position: 0 },
        { color: '#000', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('radial-gradient(circle, #333 0%, #000 100%)');
  });

  it('builds a conic gradient', () => {
    const config: GradientConfig = {
      type: 'conic',
      colors: [
        { color: '#f00', position: 0 },
        { color: '#00f', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('conic-gradient(#f00 0%, #00f 100%)');
  });

  it('throws if fewer than 2 colors', () => {
    const config = { type: 'linear' as const, angle: 90, colors: [{ color: '#fff', position: 0 }] };
    expect(() => buildGradientCSS(config)).toThrow('at least 2 colors');
  });

  it('defaults to 0deg angle for linear without angle', () => {
    const config: GradientConfig = {
      type: 'linear',
      colors: [
        { color: '#fff', position: 0 },
        { color: '#000', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('linear-gradient(0deg, #fff 0%, #000 100%)');
  });

  it('defaults radial shape to circle when radialShape is undefined', () => {
    const config: GradientConfig = {
      type: 'radial',
      colors: [
        { color: '#fff', position: 0 },
        { color: '#000', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('radial-gradient(circle, #fff 0%, #000 100%)');
  });

  it('builds a linear gradient with 3 color stops', () => {
    const config: GradientConfig = {
      type: 'linear',
      angle: 90,
      colors: [
        { color: '#f00', position: 0 },
        { color: '#0f0', position: 50 },
        { color: '#00f', position: 100 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('linear-gradient(90deg, #f00 0%, #0f0 50%, #00f 100%)');
  });

  it('sorts colors by position before building', () => {
    const config: GradientConfig = {
      type: 'linear',
      angle: 0,
      colors: [
        { color: '#00f', position: 100 },
        { color: '#f00', position: 0 },
      ],
    };
    expect(buildGradientCSS(config)).toBe('linear-gradient(0deg, #f00 0%, #00f 100%)');
  });
});

describe('parseGradientCSS', () => {
  it('parses a linear gradient', () => {
    const result = parseGradientCSS('linear-gradient(135deg, #667eea 0%, #764ba2 100%)');
    expect(result).not.toBeNull();
    expect(result!.type).toBe('linear');
    expect(result!.angle).toBe(135);
    expect(result!.colors).toHaveLength(2);
  });

  it('parses a radial gradient', () => {
    const result = parseGradientCSS('radial-gradient(circle, #333 0%, #000 100%)');
    expect(result).not.toBeNull();
    expect(result!.type).toBe('radial');
  });

  it('parses a conic gradient', () => {
    const result = parseGradientCSS('conic-gradient(#f00 0%, #00f 100%)');
    expect(result).not.toBeNull();
    expect(result!.type).toBe('conic');
  });

  it('returns null for invalid strings', () => {
    expect(parseGradientCSS('invalid')).toBeNull();
    expect(parseGradientCSS('')).toBeNull();
  });

  it('parses 3 color stops correctly', () => {
    const result = parseGradientCSS('linear-gradient(90deg, #f00 0%, #0f0 50%, #00f 100%)');
    expect(result).not.toBeNull();
    expect(result!.colors).toHaveLength(3);
    expect(result!.colors[1].color).toBe('#0f0');
    expect(result!.colors[1].position).toBe(50);
  });

  it('parses radial gradient with ellipse shape', () => {
    const result = parseGradientCSS('radial-gradient(ellipse, #fff 0%, #000 100%)');
    expect(result).not.toBeNull();
    expect(result!.type).toBe('radial');
    expect(result!.colors).toHaveLength(2);
  });

  it('filters out noise URL from colors - bug fix regression test', () => {
    const gradientWithNoise =
      'radial-gradient(circle, #e0f7fa 0%, #01579b 100%), url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==)';
    const result = parseGradientCSS(gradientWithNoise);
    expect(result).not.toBeNull();
    expect(result!.colors).toHaveLength(2);
    expect(result!.colors[0].color).toBe('#e0f7fa');
    expect(result!.colors[1].color).toBe('#01579b');
    expect(result!.colors[0].color).not.toContain('url(');
    expect(result!.colors[1].color).not.toContain('base64');
  });

  it('detects addNoise: true when noise URL is present', () => {
    const gradientWithNoise =
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%), url(data:image/png;base64,abc123)';
    const result = parseGradientCSS(gradientWithNoise);
    expect(result).not.toBeNull();
    expect(result!.addNoise).toBe(true);
  });

  it('detects addNoise: false when no noise URL', () => {
    const result = parseGradientCSS('linear-gradient(135deg, #667eea 0%, #764ba2 100%)');
    expect(result).not.toBeNull();
    expect(result!.addNoise).toBe(false);
  });
});

describe('validateGradientConfig', () => {
  it('rejects fewer than 2 colors', () => {
    expect(
      validateGradientConfig({
        type: 'linear',
        angle: 90,
        colors: [{ color: '#fff', position: 0 }],
      }),
    ).toBe(false);
  });

  it('rejects more than 5 colors', () => {
    const colors = Array.from({ length: 6 }, (_, i) => ({ color: '#fff', position: i * 20 }));
    expect(validateGradientConfig({ type: 'linear', angle: 90, colors })).toBe(false);
  });

  it('accepts valid config', () => {
    expect(
      validateGradientConfig({
        type: 'linear',
        angle: 90,
        colors: [
          { color: '#fff', position: 0 },
          { color: '#000', position: 100 },
        ],
      }),
    ).toBe(true);
  });

  it('rejects position greater than 100', () => {
    expect(
      validateGradientConfig({
        type: 'linear',
        angle: 90,
        colors: [
          { color: '#fff', position: 0 },
          { color: '#000', position: 101 },
        ],
      }),
    ).toBe(false);
  });

  it('rejects position less than 0', () => {
    expect(
      validateGradientConfig({
        type: 'linear',
        angle: 90,
        colors: [
          { color: '#fff', position: -1 },
          { color: '#000', position: 100 },
        ],
      }),
    ).toBe(false);
  });

  it('accepts 5 colors with valid positions', () => {
    const colors = Array.from({ length: 5 }, (_, i) => ({ color: '#fff', position: i * 25 }));
    expect(validateGradientConfig({ type: 'conic', colors })).toBe(true);
  });
});

describe('getWallpaperBackgroundStyle', () => {
  it('returns url() with DEFAULT_WALLPAPER_URL when wallpaper is undefined and module is default', () => {
    const result = getWallpaperBackgroundStyle(undefined, 'default');
    expect(result).toMatch(/^url\(.+\)$/);
  });

  it('returns DEFAULT_GRADIENT_CSS when wallpaper is undefined and module is gradient', () => {
    const result = getWallpaperBackgroundStyle(undefined, 'gradient');
    expect(result).toMatch(/^radial-gradient/);
    expect(result).toContain('#e0f7fa');
    expect(result).toContain('#01579b');
  });

  it('wraps URL in url() for default module', () => {
    expect(getWallpaperBackgroundStyle('https://example.com/img.jpg', 'default')).toBe(
      'url(https://example.com/img.jpg)',
    );
  });

  it('wraps idb:// URL in url() for default module', () => {
    expect(getWallpaperBackgroundStyle('idb://abc123', 'default')).toBe('url(idb://abc123)');
  });

  it('returns CSS gradient directly for gradient module', () => {
    const gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    expect(getWallpaperBackgroundStyle(gradient, 'gradient')).toBe(gradient);
  });

  it('returns CSS radial gradient directly for gradient module', () => {
    const gradient = 'radial-gradient(circle, #333 0%, #000 100%)';
    expect(getWallpaperBackgroundStyle(gradient, 'gradient')).toBe(gradient);
  });

  it('returns default url() when wallpaper is null and module is default', () => {
    // null is falsy — behaves same as undefined
    const result = getWallpaperBackgroundStyle(null as unknown as undefined, 'default');
    expect(result).toMatch(/^url\(.+\)$/);
  });

  it('returns DEFAULT_GRADIENT_CSS when wallpaper is null and module is gradient', () => {
    const result = getWallpaperBackgroundStyle(null as unknown as undefined, 'gradient');
    expect(result).toContain('radial-gradient');
  });
});

describe('getPresets', () => {
  it('returns at least 10 presets', () => {
    expect(getPresets().length).toBeGreaterThanOrEqual(10);
  });

  it('each preset has a name and config', () => {
    for (const preset of getPresets()) {
      expect(preset.name).toBeTruthy();
      expect(preset.config).toBeTruthy();
      expect(preset.config.type).toBeTruthy();
      expect(preset.config.colors.length).toBeGreaterThanOrEqual(2);
    }
  });
});
