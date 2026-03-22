import type { DynamicAppManifest } from '@shared/Constants/dynamicApps';

export interface MountedAppState {
  isLoaded: boolean;
  isLoading: boolean;
  isReady: boolean;
  hasError: boolean;
  error?: string;
  mountedAt: number;
  instance?: unknown;
}

export interface DynamicAppState {
  mountedApps: Record<string, MountedAppState>;
  registeredApps: Record<string, DynamicAppManifest>;
  hmrConnected: boolean;
  hmrError: string | null;
  devServerOffline: boolean;
  hmrRetryCount: number;

  setAppLoading: (appId: string) => void;
  setAppLoaded: (appId: string) => void;
  setAppReady: (appId: string, instance?: unknown) => void;
  setAppError: (appId: string, error: string) => void;
  clearApp: (appId: string) => void;

  registerApp: (manifest: DynamicAppManifest) => void;
  unregisterApp: (appId: string) => void;

  setHmrConnected: (connected: boolean) => void;
  setHmrError: (error: string | null) => void;
  setDevServerOffline: (offline: boolean) => void;
  incrementHmrRetry: () => void;
  resetHmrRetry: () => void;
}
