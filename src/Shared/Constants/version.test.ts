import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('version constants', () => {
  const originalWindow = global.window;
  const originalNavigator = global.navigator;

  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('__APP_VERSION__', '0.3.0');
  });

  afterEach(() => {
    global.window = originalWindow;
    global.navigator = originalNavigator;
    vi.stubEnv('PROD', false);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('APP_VERSION', () => {
    it('should use __APP_VERSION__ from Vite', async () => {
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      vi.resetModules();
      const { APP_VERSION } = await import('./version');
      expect(APP_VERSION).toBe('0.3.0');
    });

    it('should fallback to 0.0.0 if __APP_VERSION__ is not defined', async () => {
      vi.stubGlobal('__APP_VERSION__', undefined);
      vi.resetModules();
      const { APP_VERSION } = await import('./version');
      expect(APP_VERSION).toBe('0.0.0');
    });

    it('should match semver format', async () => {
      vi.stubGlobal('__APP_VERSION__', '1.2.3');
      vi.resetModules();
      const { APP_VERSION } = await import('./version');
      expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  describe('getReleaseType', () => {
    it('should return "web" when runtime is "browser"', async () => {
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('web');
    });

    it('should return "docker" when runtime is "docker"', async () => {
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('docker');
    });

    it('should return "electron" when runtime is "electron"', async () => {
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      vi.resetModules();
      const { getReleaseType } = await import('./version');
      expect(getReleaseType()).toBe('electron');
    });
  });

  describe('getEnvironment', () => {
    it('should return "dev" when PROD is false', async () => {
      vi.stubEnv('PROD', false);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getEnvironment } = await import('./version');
      expect(getEnvironment()).toBe('dev');
    });

    it('should return "prod" when PROD is true', async () => {
      vi.stubEnv('PROD', true);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getEnvironment } = await import('./version');
      expect(getEnvironment()).toBe('prod');
    });
  });

  describe('getVersionString', () => {
    it('should return formatted string for docker prod', async () => {
      vi.stubEnv('PROD', true);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.3.0 \u2022 docker \u2022 prod');
    });

    it('should return formatted string for web dev', async () => {
      vi.stubEnv('PROD', false);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.3.0 \u2022 web \u2022 dev');
    });

    it('should return formatted string for electron prod', async () => {
      vi.stubEnv('PROD', true);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      vi.resetModules();
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.3.0 \u2022 electron \u2022 prod');
    });

    it('should return formatted string for electron dev', async () => {
      vi.stubEnv('PROD', false);
      vi.stubGlobal('__APP_VERSION__', '0.3.0');
      global.window = {} as Window & typeof globalThis;
      global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;
      vi.resetModules();
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v0.3.0 \u2022 electron \u2022 dev');
    });

    it('should reflect version changes from package.json', async () => {
      vi.stubEnv('PROD', true);
      vi.stubGlobal('__APP_VERSION__', '1.2.3');
      global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
      global.navigator = { userAgent: 'Chrome' } as Navigator;
      vi.resetModules();
      const { getVersionString } = await import('./version');
      const result = getVersionString();
      expect(result).toBe('v1.2.3 \u2022 docker \u2022 prod');
    });
  });
});
