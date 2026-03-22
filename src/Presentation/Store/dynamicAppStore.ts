import { create } from 'zustand';
import type { DynamicAppState, MountedAppState } from '@/Shared/Interfaces/IDynamicAppStore';
import type { DynamicAppManifest } from '@shared/Constants/dynamicApps';

const DEFAULT_APP_STATE: MountedAppState = {
  isLoaded: false,
  isLoading: false,
  isReady: false,
  hasError: false,
  error: undefined,
  mountedAt: 0,
  instance: undefined,
};

export const useDynamicAppStore = create<DynamicAppState>(set => ({
  mountedApps: {},
  registeredApps: {},
  hmrConnected: false,
  hmrError: null,
  devServerOffline: false,
  hmrRetryCount: 0,

  setAppLoading: appId =>
    set(state => ({
      mountedApps: {
        ...state.mountedApps,
        [appId]: {
          ...DEFAULT_APP_STATE,
          isLoading: true,
          mountedAt: Date.now(),
        },
      },
    })),

  setAppLoaded: appId =>
    set(state => ({
      mountedApps: {
        ...state.mountedApps,
        [appId]: {
          ...(state.mountedApps[appId] || DEFAULT_APP_STATE),
          isLoaded: true,
          isLoading: false,
          hasError: false,
          error: undefined,
        },
      },
    })),

  setAppReady: (appId, instance?) =>
    set(state => ({
      mountedApps: {
        ...state.mountedApps,
        [appId]: {
          ...(state.mountedApps[appId] || DEFAULT_APP_STATE),
          isReady: true,
          isLoaded: true,
          isLoading: false,
          instance: instance ?? state.mountedApps[appId]?.instance,
        },
      },
    })),

  setAppError: (appId, error) =>
    set(state => ({
      mountedApps: {
        ...state.mountedApps,
        [appId]: {
          ...(state.mountedApps[appId] || DEFAULT_APP_STATE),
          isLoaded: false,
          isLoading: false,
          isReady: false,
          hasError: true,
          error,
        },
      },
    })),

  clearApp: appId =>
    set(state => {
      const { [appId]: _, ...rest } = state.mountedApps;
      return { mountedApps: rest };
    }),

  registerApp: (manifest: DynamicAppManifest) =>
    set(state => ({
      registeredApps: {
        ...state.registeredApps,
        [manifest.id]: manifest,
      },
    })),

  unregisterApp: appId =>
    set(state => {
      const { [appId]: _, ...rest } = state.registeredApps;
      return { registeredApps: rest };
    }),

  setHmrConnected: connected => set({ hmrConnected: connected, devServerOffline: !connected }),

  setHmrError: error => set({ hmrError: error }),

  setDevServerOffline: offline => set({ devServerOffline: offline }),

  incrementHmrRetry: () => set(state => ({ hmrRetryCount: state.hmrRetryCount + 1 })),

  resetHmrRetry: () => set({ hmrRetryCount: 0 }),
}));
