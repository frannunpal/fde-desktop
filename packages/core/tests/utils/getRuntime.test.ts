import { describe, it, expect, afterEach } from 'vitest';

describe('getRuntime', () => {
  const originalWindow = global.window;
  const originalNavigator = global.navigator;

  afterEach(() => {
    global.window = originalWindow;
    global.navigator = originalNavigator;
  });

  it('should return "browser" when window is undefined', async () => {
    // @ts-expect-error -- testing undefined window behavior
    delete global.window;

    const { getRuntime } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('browser');
  });

  it('should return "docker" when __FDE_IN_DOCKER__ is true', async () => {
    global.window = {
      __FDE_IN_DOCKER__: true,
    } as unknown as Window & typeof globalThis;

    const { getRuntime, isDocker } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('docker');
    expect(isDocker()).toBe(true);
  });

  it('should return "electron" when userAgent contains Electron', async () => {
    global.window = {} as Window & typeof globalThis;
    global.navigator = {
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Electron/28.0.0',
    } as Navigator;

    const { getRuntime, isElectron } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('electron');
    expect(isElectron()).toBe(true);
  });

  it('should return "browser" when not in Docker or Electron', async () => {
    global.window = {} as Window & typeof globalThis;
    global.navigator = {
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0',
    } as Navigator;

    const { getRuntime, isBrowser } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('browser');
    expect(isBrowser()).toBe(true);
  });

  it('should prioritize Docker over Electron when both flags are set', async () => {
    global.window = {
      __FDE_IN_DOCKER__: true,
    } as unknown as Window & typeof globalThis;
    global.navigator = {
      userAgent: 'Electron/28.0.0',
    } as Navigator;

    const { getRuntime } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('docker');
  });

  it('should return browser when __FDE_IN_DOCKER__ is explicitly false', async () => {
    global.window = {
      __FDE_IN_DOCKER__: false,
    } as unknown as Window & typeof globalThis;
    global.navigator = {
      userAgent: 'Chrome/120.0.0.0',
    } as Navigator;

    const { getRuntime } = await import('../../src/utils/getRuntime');
    expect(getRuntime()).toBe('browser');
  });

  it('should return correct values for helper functions in browser mode', async () => {
    global.window = {} as Window & typeof globalThis;
    global.navigator = { userAgent: 'Chrome' } as Navigator;

    const { isDocker, isElectron, isBrowser } = await import('../../src/utils/getRuntime');
    expect(isDocker()).toBe(false);
    expect(isElectron()).toBe(false);
    expect(isBrowser()).toBe(true);
  });

  it('should return correct values for helper functions in docker mode', async () => {
    global.window = { __FDE_IN_DOCKER__: true } as unknown as Window & typeof globalThis;
    global.navigator = { userAgent: 'Chrome' } as Navigator;

    const { isDocker, isElectron, isBrowser } = await import('../../src/utils/getRuntime');
    expect(isDocker()).toBe(true);
    expect(isElectron()).toBe(false);
    expect(isBrowser()).toBe(false);
  });

  it('should return correct values for helper functions in electron mode', async () => {
    global.window = {} as Window & typeof globalThis;
    global.navigator = { userAgent: 'Electron/28.0.0' } as Navigator;

    const { isDocker, isElectron, isBrowser } = await import('../../src/utils/getRuntime');
    expect(isDocker()).toBe(false);
    expect(isElectron()).toBe(true);
    expect(isBrowser()).toBe(false);
  });

  describe('isDev', () => {
    it('should return false when window is undefined', async () => {
      // @ts-expect-error -- testing undefined window behavior
      delete global.window;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(false);
    });

    it('should return true when __IS_DEV__ is true', async () => {
      global.window = { __IS_DEV__: true } as unknown as Window & typeof globalThis;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(true);
    });

    it('should return true when hostname is localhost', async () => {
      global.window = {
        __IS_DEV__: false,
        location: { hostname: 'localhost' },
      } as unknown as Window & typeof globalThis;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(true);
    });

    it('should return true when hostname is 127.0.0.1', async () => {
      global.window = {
        __IS_DEV__: false,
        location: { hostname: '127.0.0.1' },
      } as unknown as Window & typeof globalThis;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(true);
    });

    it('should return false when __IS_DEV__ is false and hostname is not localhost', async () => {
      global.window = {
        __IS_DEV__: false,
        location: { hostname: 'example.com' },
      } as unknown as Window & typeof globalThis;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(false);
    });

    it('should prioritize __IS_DEV__ over hostname', async () => {
      global.window = {
        __IS_DEV__: true,
        location: { hostname: 'example.com' },
      } as unknown as Window & typeof globalThis;

      const { isDev } = await import('../../src/utils/getRuntime');
      expect(isDev()).toBe(true);
    });
  });
});
