import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useDynamicAppStore } from './dynamicAppStore';
import type { DynamicAppManifest } from '@shared/Constants/dynamicApps';

describe('dynamicAppStore', () => {
  beforeEach(() => {
    useDynamicAppStore.setState({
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
      useDynamicAppStore.getState().setAppLoading('test-app');

      const state = useDynamicAppStore.getState();
      expect(state.mountedApps['test-app']).toBeDefined();
      expect(state.mountedApps['test-app'].isLoading).toBe(true);
      expect(state.mountedApps['test-app'].isLoaded).toBe(false);
      expect(state.mountedApps['test-app'].isReady).toBe(false);
      expect(state.mountedApps['test-app'].hasError).toBe(false);
    });

    it('should set mountedAt timestamp', () => {
      const before = Date.now();
      useDynamicAppStore.getState().setAppLoading('test-app');
      const after = Date.now();

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.mountedAt).toBeGreaterThanOrEqual(before);
      expect(appState.mountedAt).toBeLessThanOrEqual(after);
    });
  });

  describe('setAppLoaded', () => {
    it('should set app as loaded', () => {
      useDynamicAppStore.getState().setAppLoading('test-app');
      useDynamicAppStore.getState().setAppLoaded('test-app');

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.isLoaded).toBe(true);
      expect(appState.isLoading).toBe(false);
      expect(appState.hasError).toBe(false);
    });

    it('should clear error when app loads successfully', () => {
      useDynamicAppStore.getState().setAppLoading('test-app');
      useDynamicAppStore.getState().setAppError('test-app', 'Some error');
      useDynamicAppStore.getState().setAppLoaded('test-app');

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.hasError).toBe(false);
      expect(appState.error).toBeUndefined();
    });
  });

  describe('setAppReady', () => {
    it('should set app as ready', () => {
      useDynamicAppStore.getState().setAppLoading('test-app');
      useDynamicAppStore.getState().setAppReady('test-app');

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.isReady).toBe(true);
      expect(appState.isLoaded).toBe(true);
      expect(appState.isLoading).toBe(false);
    });

    it('should store instance when provided', () => {
      const mockInstance = { unmount: vi.fn() };
      useDynamicAppStore.getState().setAppLoading('test-app');
      useDynamicAppStore.getState().setAppReady('test-app', mockInstance);

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.instance).toBe(mockInstance);
    });
  });

  describe('setAppError', () => {
    it('should set app error state', () => {
      useDynamicAppStore.getState().setAppLoading('test-app');
      useDynamicAppStore.getState().setAppError('test-app', 'Failed to load');

      const appState = useDynamicAppStore.getState().mountedApps['test-app'];
      expect(appState.hasError).toBe(true);
      expect(appState.error).toBe('Failed to load');
      expect(appState.isLoaded).toBe(false);
      expect(appState.isLoading).toBe(false);
      expect(appState.isReady).toBe(false);
    });
  });

  describe('clearApp', () => {
    it('should remove app from mounted apps', () => {
      useDynamicAppStore.getState().setAppLoading('app1');
      useDynamicAppStore.getState().setAppLoading('app2');
      useDynamicAppStore.getState().clearApp('app1');

      const state = useDynamicAppStore.getState();
      expect(state.mountedApps['app1']).toBeUndefined();
      expect(state.mountedApps['app2']).toBeDefined();
    });
  });

  describe('registerApp', () => {
    it('should register a dynamic app', () => {
      const manifest: DynamicAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      useDynamicAppStore.getState().registerApp(manifest);

      const state = useDynamicAppStore.getState();
      expect(state.registeredApps['test-app']).toEqual(manifest);
    });

    it('should update existing app registration', () => {
      const manifest1: DynamicAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      const manifest2: DynamicAppManifest = {
        id: 'test-app',
        name: 'Updated App',
        version: '2.0.0',
        icon: '🎮',
        entry: 'test-app/index.js',
        window: { defaultWidth: 800 },
      };

      useDynamicAppStore.getState().registerApp(manifest1);
      useDynamicAppStore.getState().registerApp(manifest2);

      const state = useDynamicAppStore.getState();
      expect(state.registeredApps['test-app']).toEqual(manifest2);
    });
  });

  describe('unregisterApp', () => {
    it('should unregister a dynamic app', () => {
      const manifest: DynamicAppManifest = {
        id: 'test-app',
        name: 'Test App',
        version: '1.0.0',
        icon: '📦',
        entry: 'test-app/index.js',
        window: {},
      };

      useDynamicAppStore.getState().registerApp(manifest);
      useDynamicAppStore.getState().unregisterApp('test-app');

      const state = useDynamicAppStore.getState();
      expect(state.registeredApps['test-app']).toBeUndefined();
    });
  });

  describe('setHmrConnected', () => {
    it('should set hmrConnected to true', () => {
      useDynamicAppStore.getState().setHmrConnected(true);

      const state = useDynamicAppStore.getState();
      expect(state.hmrConnected).toBe(true);
      expect(state.devServerOffline).toBe(false);
    });

    it('should set devServerOffline when hmrConnected is false', () => {
      useDynamicAppStore.getState().setHmrConnected(false);

      const state = useDynamicAppStore.getState();
      expect(state.hmrConnected).toBe(false);
      expect(state.devServerOffline).toBe(true);
    });
  });

  describe('setHmrError', () => {
    it('should set hmr error', () => {
      useDynamicAppStore.getState().setHmrError('Connection failed');

      expect(useDynamicAppStore.getState().hmrError).toBe('Connection failed');
    });

    it('should clear hmr error', () => {
      useDynamicAppStore.getState().setHmrError('Error');
      useDynamicAppStore.getState().setHmrError(null);

      expect(useDynamicAppStore.getState().hmrError).toBeNull();
    });
  });

  describe('setDevServerOffline', () => {
    it('should set devServerOffline to true', () => {
      useDynamicAppStore.getState().setDevServerOffline(true);

      expect(useDynamicAppStore.getState().devServerOffline).toBe(true);
    });

    it('should set devServerOffline to false', () => {
      useDynamicAppStore.getState().setDevServerOffline(true);
      useDynamicAppStore.getState().setDevServerOffline(false);

      expect(useDynamicAppStore.getState().devServerOffline).toBe(false);
    });
  });

  describe('incrementHmrRetry and resetHmrRetry', () => {
    it('should increment retry count', () => {
      useDynamicAppStore.getState().incrementHmrRetry();
      expect(useDynamicAppStore.getState().hmrRetryCount).toBe(1);

      useDynamicAppStore.getState().incrementHmrRetry();
      expect(useDynamicAppStore.getState().hmrRetryCount).toBe(2);
    });

    it('should reset retry count', () => {
      useDynamicAppStore.getState().incrementHmrRetry();
      useDynamicAppStore.getState().incrementHmrRetry();
      useDynamicAppStore.getState().resetHmrRetry();

      expect(useDynamicAppStore.getState().hmrRetryCount).toBe(0);
    });
  });

  describe('multiple apps', () => {
    it('should manage multiple apps independently', () => {
      useDynamicAppStore.getState().setAppLoading('app1');
      useDynamicAppStore.getState().setAppLoading('app2');
      useDynamicAppStore.getState().setAppLoaded('app1');
      useDynamicAppStore.getState().setAppError('app2', 'Failed');

      const state = useDynamicAppStore.getState();

      expect(state.mountedApps['app1'].isLoaded).toBe(true);
      expect(state.mountedApps['app1'].hasError).toBe(false);

      expect(state.mountedApps['app2'].isLoaded).toBe(false);
      expect(state.mountedApps['app2'].hasError).toBe(true);
    });
  });
});
