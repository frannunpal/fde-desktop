import { create } from 'zustand';
import type { CustomAppState, MountedAppState } from '../interfaces';
import type { CustomAppManifest } from '../constants';

const DEFAULT_APP_STATE: MountedAppState = {
  isLoaded: false,
  isLoading: false,
  isReady: false,
  hasError: false,
  error: undefined,
  mountedAt: 0,
  instance: undefined,
};

export const useCustomAppStore = create<CustomAppState>(set => ({
  mountedApps: {},
  registeredApps: {},
  hmrConnected: false,
  hmrError: null,
  devServerOffline: false,
  hmrRetryCount: 0,

  setAppLoading: (appId: string) =>
    set((state: CustomAppState) => ({
      mountedApps: {
        ...state.mountedApps,
        [appId]: {
          ...DEFAULT_APP_STATE,
          isLoading: true,
          mountedAt: Date.now(),
        },
      },
    })),

  setAppLoaded: (appId: string) =>
    set((state: CustomAppState) => ({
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

  setAppReady: (appId: string, instance?: unknown) =>
    set((state: CustomAppState) => ({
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

  setAppError: (appId: string, error: string) =>
    set((state: CustomAppState) => ({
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

  clearApp: (appId: string) =>
    set((state: CustomAppState) => {
      const { [appId]: _, ...rest } = state.mountedApps;
      return { mountedApps: rest };
    }),

  registerApp: (manifest: CustomAppManifest) =>
    set((state: CustomAppState) => ({
      registeredApps: {
        ...state.registeredApps,
        [manifest.id]: manifest,
      },
    })),

  unregisterApp: (appId: string) =>
    set((state: CustomAppState) => {
      const { [appId]: _, ...rest } = state.registeredApps;
      return { registeredApps: rest };
    }),

  setHmrConnected: (connected: boolean) =>
    set({ hmrConnected: connected, devServerOffline: !connected }),

  setHmrError: (error: string | null) => set({ hmrError: error }),

  setDevServerOffline: (offline: boolean) => set({ devServerOffline: offline }),

  incrementHmrRetry: () =>
    set((state: CustomAppState) => ({ hmrRetryCount: state.hmrRetryCount + 1 })),

  resetHmrRetry: () => set({ hmrRetryCount: 0 }),
}));
