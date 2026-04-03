import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getBaseUrl,
  resolveUrl,
  resetBaseUrlCache,
  setTestBaseUrl,
} from '../../src/utils/getBaseUrl';

describe.skip('getBaseUrl', () => {
  const originalQuerySelector = document.querySelector;

  beforeEach(() => {
    resetBaseUrlCache();
    setTestBaseUrl(null);
  });

  afterEach(() => {
    document.querySelector = originalQuerySelector;
    vi.unstubAllGlobals();
    setTestBaseUrl(null);
  });

  it('returns "/" when no base element and BASE_URL is undefined', () => {
    setTestBaseUrl(null);
    document.querySelector = vi.fn().mockReturnValue(null);

    const result = getBaseUrl();

    expect(result).toBe('/');
  });

  it('returns testBaseUrl when set', () => {
    setTestBaseUrl('/custom-base/');
    document.querySelector = vi.fn().mockReturnValue(null);

    const result = getBaseUrl();

    expect(result).toBe('/custom-base/');
  });

  it('returns "/" when testBaseUrl is "/"', () => {
    setTestBaseUrl('/');
    document.querySelector = vi.fn().mockReturnValue(null);

    const result = getBaseUrl();

    expect(result).toBe('/');
  });

  it('returns base element href when present', () => {
    const mockBaseElement = document.createElement('base');
    mockBaseElement.setAttribute('href', '/app-path/');
    document.querySelector = vi.fn().mockReturnValue(mockBaseElement);

    const result = getBaseUrl();

    expect(result).toBe('/app-path/');
  });

  it('returns "/" when base element has no href attribute', () => {
    const mockBaseElement = document.createElement('base');
    document.querySelector = vi.fn().mockReturnValue(mockBaseElement);

    const result = getBaseUrl();

    expect(result).toBe('/');
  });

  it('caches the result and does not recalculate on subsequent calls', () => {
    const mockBaseElement = document.createElement('base');
    mockBaseElement.setAttribute('href', '/cached/');
    document.querySelector = vi.fn().mockReturnValue(mockBaseElement);

    getBaseUrl();
    getBaseUrl();
    getBaseUrl();

    expect(document.querySelector).toHaveBeenCalledTimes(1);
  });
});

describe.skip('resolveUrl', () => {
  beforeEach(() => {
    resetBaseUrlCache();
    setTestBaseUrl(null);
  });

  afterEach(() => {
    setTestBaseUrl(null);
  });

  it('returns empty string for empty input', () => {
    expect(resolveUrl('')).toBe('');
  });

  it('leaves https URLs unchanged', () => {
    expect(resolveUrl('https://example.com/file.jpg')).toBe('https://example.com/file.jpg');
  });

  it('leaves http URLs unchanged', () => {
    expect(resolveUrl('http://example.com/file.jpg')).toBe('http://example.com/file.jpg');
  });

  it('leaves idb:// URLs unchanged', () => {
    expect(resolveUrl('idb://abc123')).toBe('idb://abc123');
  });

  it('leaves blob: URLs unchanged', () => {
    expect(resolveUrl('blob:http://localhost/test')).toBe('blob:http://localhost/test');
  });

  it('leaves absolute paths starting with / unchanged', () => {
    expect(resolveUrl('/absolute/path/file.jpg')).toBe('/absolute/path/file.jpg');
  });

  it('prepends base URL to relative paths', () => {
    setTestBaseUrl('/');

    expect(resolveUrl('Desktop/file.jpg')).toBe('/Desktop/file.jpg');
  });

  it('handles base URL without trailing slash', () => {
    setTestBaseUrl('/app');

    expect(resolveUrl('Desktop/file.jpg')).toBe('/app/Desktop/file.jpg');
  });

  it('handles base URL with trailing slash', () => {
    setTestBaseUrl('/app/');

    expect(resolveUrl('Desktop/file.jpg')).toBe('/app/Desktop/file.jpg');
  });

  it('does not double slash when base ends without slash and path starts with slash', () => {
    setTestBaseUrl('/app');

    expect(resolveUrl('/Desktop/file.jpg')).toBe('/Desktop/file.jpg');
  });

  it('handles subdirectory base URLs correctly', () => {
    setTestBaseUrl('/fran-desktop/');

    expect(resolveUrl('Desktop/wallpaper.jpg')).toBe('/fran-desktop/Desktop/wallpaper.jpg');
  });

  it('handles nested files correctly', () => {
    setTestBaseUrl('/repo/');

    expect(resolveUrl('Images/wallpaper.jpg')).toBe('/repo/Images/wallpaper.jpg');
  });

  it('handles root base URL correctly', () => {
    setTestBaseUrl('/');

    expect(resolveUrl('Games/doom.jsdos')).toBe('/Games/doom.jsdos');
  });
});
