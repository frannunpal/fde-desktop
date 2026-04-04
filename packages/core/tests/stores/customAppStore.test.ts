// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useCustomAppStore } from '../../src';
import type { CustomAppManifest } from '../../src';

describe('customAppStore', () => {
  beforeEach(() => {
    useCustomAppStore.setState({
      mountedApps: {},
      registeredApps: {},
      hmrConnected: false,
      hmrError: null,
      devServerOffline: false,
      hmrRetryCount: 0,
    });
  });

  describe('setAppLoading', () => {
    it('should set app as loading', () => {
      useCustomAppStore.getState().setAppLoading('test-app');

      const state = useCustomAppStore.getState();
      expect(state.mountedApps['test-app']).toBeDefined();
      expect(state.mountedApps['test-app'].isLoading).toBe(true);
      expect(state.mountedApps['test-app'].isLoaded).toBe(false);
      expect(state.mountedApps['test-app'].isReady).toBe(false);
      expect(state.mountedApps['test-app'].hasError).toBe(false);
    });

    it('should set mountedAt timestamp', () => {
      const before = Date.now();
      useCustomAppStore.getState().setAppLoading('test-app');
      const after = Date.now();

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.mountedAt).toBeGreaterThanOrEqual(before);
      expect(appState.mountedAt).toBeLessThanOrEqual(after);
    });
  });

  describe('setAppLoaded', () => {
    it('should set app as loaded', () => {
      useCustomAppStore.getState().setAppLoading('test-app');
      useCustomAppStore.getState().setAppLoaded('test-app');

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.isLoaded).toBe(true);
      expect(appState.isLoading).toBe(false);
      expect(appState.hasError).toBe(false);
    });

    it('should clear error when app loads successfully', () => {
      useCustomAppStore.getState().setAppLoading('test-app');
      useCustomAppStore.getState().setAppError('test-app', 'Some error');
      useCustomAppStore.getState().setAppLoaded('test-app');

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.hasError).toBe(false);
      expect(appState.error).toBeUndefined();
    });
  });

  describe('setAppReady', () => {
    it('should set app as ready', () => {
      useCustomAppStore.getState().setAppLoading('test-app');
      useCustomAppStore.getState().setAppReady('test-app');

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.isReady).toBe(true);
      expect(appState.isLoaded).toBe(true);
      expect(appState.isLoading).toBe(false);
    });

    it('should store instance when provided', () => {
      const mockInstance = { unmount: vi.fn() };
      useCustomAppStore.getState().setAppLoading('test-app');
      useCustomAppStore.getState().setAppReady('test-app', mockInstance);

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.instance).toBe(mockInstance);
    });
  });

  describe('setAppError', () => {
    it('should set app error state', () => {
      useCustomAppStore.getState().setAppLoading('test-app');
      useCustomAppStore.getState().setAppError('test-app', 'Failed to load');

      const appState = useCustomAppStore.getState().mountedApps['test-app'];
      expect(appState.hasError).toBe(true);
      expect(appState.error).toBe('Failed to load');
      expect(appState.isLoaded).toBe(false);
      expect(appState.isLoading).toBe(false);
      expect(appState.isReady).toBe(false);
    });
  });

  describe('clearApp', () => {
    it('should remove app from mounted apps', () => {
      useCustomAppStore.getState().setAppLoading('app1');
      useCustomAppStore.getState().setAppLoading('app2');
      useCustomAppStore.getState().clearApp('app1');

      const state = useCustomAppStore.getState();
      expect(state.mountedApps['app1']).toBeUndefined();
      expect(state.mountedApps['app2']).toBeDefined();
    });
  });

  describe('registerApp', () => {
    it('should register a custom app', () => {
      const manifest: CustomAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      useCustomAppStore.getState().registerApp(manifest);

      const state = useCustomAppStore.getState();
      expect(state.registeredApps['test-app']).toEqual(manifest);
    });

    it('should update existing app registration', () => {
      const manifest1: CustomAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      const manifest2: CustomAppManifest = {
        id: 'test-app',
        name: 'Updated App',
        version: '2.0.0',
        icon: '🎮',
        entry: 'test-app/index.js',
        window: { defaultWidth: 800 },
      };

      useCustomAppStore.getState().registerApp(manifest1);
      useCustomAppStore.getState().registerApp(manifest2);

      const state = useCustomAppStore.getState();
      expect(state.registeredApps['test-app']).toEqual(manifest2);
    });
  });

  describe('unregisterApp', () => {
    it('should unregister a custom app', () => {
      const manifest: CustomAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      useCustomAppStore.getState().registerApp(manifest);
      useCustomAppStore.getState().unregisterApp('test-app');

      const state = useCustomAppStore.getState();
      expect(state.registeredApps['test-app']).toBeUndefined();
    });
  });

  describe('setHmrConnected', () => {
    it('should set hmrConnected to true', () => {
      useCustomAppStore.getState().setHmrConnected(true);

      const state = useCustomAppStore.getState();
      expect(state.hmrConnected).toBe(true);
      expect(state.devServerOffline).toBe(false);
    });

    it('should set devServerOffline when hmrConnected is false', () => {
      useCustomAppStore.getState().setHmrConnected(false);

      const state = useCustomAppStore.getState();
      expect(state.hmrConnected).toBe(false);
      expect(state.devServerOffline).toBe(true);
    });
  });

  describe('setHmrError', () => {
    it('should set hmr error', () => {
      useCustomAppStore.getState().setHmrError('Connection failed');

      expect(useCustomAppStore.getState().hmrError).toBe('Connection failed');
    });

    it('should clear hmr error', () => {
      useCustomAppStore.getState().setHmrError('Error');
      useCustomAppStore.getState().setHmrError(null);

      expect(useCustomAppStore.getState().hmrError).toBeNull();
    });
  });

  describe('setDevServerOffline', () => {
    it('should set devServerOffline to true', () => {
      useCustomAppStore.getState().setDevServerOffline(true);

      expect(useCustomAppStore.getState().devServerOffline).toBe(true);
    });

    it('should set devServerOffline to false', () => {
      useCustomAppStore.getState().setDevServerOffline(true);
      useCustomAppStore.getState().setDevServerOffline(false);

      expect(useCustomAppStore.getState().devServerOffline).toBe(false);
    });
  });

  describe('incrementHmrRetry and resetHmrRetry', () => {
    it('should increment retry count', () => {
      useCustomAppStore.getState().incrementHmrRetry();
      expect(useCustomAppStore.getState().hmrRetryCount).toBe(1);

      useCustomAppStore.getState().incrementHmrRetry();
      expect(useCustomAppStore.getState().hmrRetryCount).toBe(2);
    });

    it('should reset retry count', () => {
      useCustomAppStore.getState().incrementHmrRetry();
      useCustomAppStore.getState().incrementHmrRetry();
      useCustomAppStore.getState().resetHmrRetry();

      expect(useCustomAppStore.getState().hmrRetryCount).toBe(0);
    });
  });

  describe('multiple apps', () => {
    it('should manage multiple apps independently', () => {
      useCustomAppStore.getState().setAppLoading('app1');
      useCustomAppStore.getState().setAppLoading('app2');
      useCustomAppStore.getState().setAppLoaded('app1');
      useCustomAppStore.getState().setAppError('app2', 'Failed');

      const state = useCustomAppStore.getState();

      expect(state.mountedApps['app1'].isLoaded).toBe(true);
      expect(state.mountedApps['app1'].hasError).toBe(false);

      expect(state.mountedApps['app2'].isLoaded).toBe(false);
      expect(state.mountedApps['app2'].hasError).toBe(true);
    });
  });
});
