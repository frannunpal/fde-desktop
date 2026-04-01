import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('version constants', () => {
  const originalWindow = global.window;
  const originalNavigator = global.navigator;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    global.window = originalWindow;
    global.navigator = originalNavigator;
    vi.stubEnv('PROD', false);
    vi.restoreAllMocks();
  });

  describe('APP_VERSION', () => {
    it('should export the correct version', async () => {
      const { APP_VERSION } = await import('./version');
      expect(APP_VERSION).toBe('0.1.11');
    });
  });

  describe('getReleaseType', () => {
    it('should return "web" when runtime is "browser"', async () => {
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('web');
    });

    it('should return "docker" when runtime is "docker"', async () => {
      global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('docker');
    });

    it('should return "electron" when runtime is "electron"', async () => {
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('electron');
    });
  });

  describe('getEnvironment', () => {
    it('should return "dev" when PROD is false', async () => {
      vi.stubEnv('PROD', false);
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getEnvironment } = await import('./version');
      expect(getEnvironment()).toBe('dev');
    });

    it('should return "prod" when PROD is true', async () => {
      vi.stubEnv('PROD', true);
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getEnvironment } = await import('./version');
      expect(getEnvironment()).toBe('prod');
    });
  });

  describe('getVersionString', () => {
    it('should return formatted string for docker prod', async () => {
      vi.stubEnv('PROD', true);
      global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.1.11 \u2022 docker \u2022 prod');
    });

    it('should return formatted string for web dev', async () => {
      vi.stubEnv('PROD', false);
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.1.11 \u2022 web \u2022 dev');
    });

    it('should return formatted string for electron prod', async () => {
      vi.stubEnv('PROD', true);
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.1.11 \u2022 electron \u2022 prod');
    });

    it('should return formatted string for electron dev', async () => {
      vi.stubEnv('PROD', false);
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.1.11 \u2022 electron \u2022 dev');
    });
  });
});
