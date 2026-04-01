import { useEffect, useRef, useCallback } from 'react';
import { useCustomAppStore } from '@/Presentation/Store/customAppStore';
import { useDesktopStore } from '@/Presentation/Store/desktopStore';
import { useNotifications } from '@/Presentation/Hooks/useNotifications';
import {
  type CustomAppManifest,
  updateManifestCache,
  removeFromManifestCache,
  clearManifestCache,
  syncWithServer,
} from '@shared/Constants/customApps';
import { isDocker, isDev, getRuntime } from '@shared/Utils/getRuntime';

interface HMRMessage {
  type: 'reload' | 'app-registered' | 'app-unregistered' | 'app-error';
  appId: string;
  timestamp: number;
  manifest?: CustomAppManifest;
  error?: string;
}

type AppReloadCallback = (appId: string) => void;
type AppRegisteredCallback = (manifest: CustomAppManifest) => void;
type AppUnregisteredCallback = (appId: string) => void;

interface HMRCallbacks {
  onReload: AppReloadCallback;
  onRegistered?: AppRegisteredCallback;
  onUnregistered?: AppUnregisteredCallback;
}

const callbacks = new Set<HMRCallbacks>();
let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
let initialConnectionTimeout: ReturnType<typeof setTimeout> | null = null;
let isConnecting = false;
let connectionId = 0;
let bc: BroadcastChannel | null = null;
let endpointCheckInProgress = false;
let isConnected = false;

/**
 * Reset connection state - useful for testing
 * @internal
 */
export function resetHMRState(): void {
  callbacks.clear();
  ws = null;
  reconnectTimeout = null;
  initialConnectionTimeout = null;
  isConnecting = false;
  connectionId = 0;
  bc = null;
  endpointCheckInProgress = false;
  isConnected = false;
}

const INITIAL_TIMEOUT = 10000;
const RECONNECT_INTERVAL = 2000;
const MAX_INITIAL_RETRIES = 5;
let initialRetryCount = 0;

function getWebSocketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  return `${protocol}//${host}/api/hmr`;
}

export async function checkHMREndpointExists(): Promise<boolean> {
  try {
    const response = await fetch('/api/hmr', { method: 'HEAD' });
    // Only Docker HMR server returns 426 (Upgrade Required) or 400 (Bad Request)
    // GitHub Pages and other static hosts return 200 for all paths (SPA fallback)
    return response.status === 426 || response.status === 400;
  } catch {
    return false;
  }
}

function cleanup(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
  if (initialConnectionTimeout) {
    clearTimeout(initialConnectionTimeout);
    initialConnectionTimeout = null;
  }
  isConnecting = false;
}

function setupBroadcastChannel(onMessage: (data: HMRMessage) => void): void {
  if (typeof BroadcastChannel === 'undefined') return;

  bc = new BroadcastChannel('fde-custom-apps');
  bc.onmessage = event => {
    const message = event.data as HMRMessage;
    // Mark as coming from broadcast to prevent rebroadcast loop
    (message as HMRMessage & { _fromBroadcast?: boolean })._fromBroadcast = true;
    onMessage(message);
  };
}

function broadcastToTabs(message: HMRMessage): void {
  bc?.postMessage(message);
}

async function syncAppsOnConnect(): Promise<void> {
  // Wait for initFs to complete before syncing to avoid double-registration race condition
  if (!useDesktopStore.getState().isFsReady) {
    await new Promise<void>(resolve => {
      const unsub = useDesktopStore.subscribe(state => {
        if (state.isFsReady) {
          unsub();
          resolve();
        }
      });
    });
  }

  try {
    const currentApps = useCustomAppStore.getState().registeredApps;
    const { added, removed } = await syncWithServer(currentApps);

    for (const app of added) {
      useCustomAppStore.getState().registerApp(app);
      useDesktopStore.getState().handleCustomAppRegistered?.(app);
    }

    for (const appId of removed) {
      useCustomAppStore.getState().unregisterApp(appId);
      useDesktopStore.getState().handleCustomAppUnregistered?.(appId);
    }
  } catch (err) {
    console.warn('[HMR] Failed to sync apps on connect:', err);
  }
}

function connect(
  onMessage: (data: HMRMessage) => void,
  onOffline: () => void,
  onOnline: () => void,
): WebSocket | null {
  if (isConnecting || (ws && ws.readyState === WebSocket.OPEN)) {
    return ws;
  }

  const url = getWebSocketUrl();
  const currentConnectionId = ++connectionId;
  isConnecting = true;

  ws = new WebSocket(url);

  initialConnectionTimeout = setTimeout(() => {
    if (ws && ws.readyState !== WebSocket.OPEN && currentConnectionId === connectionId) {
      console.warn('[HMR] Initial connection timeout');
      initialRetryCount++;

      if (initialRetryCount >= MAX_INITIAL_RETRIES) {
        console.warn('[HMR] Max initial retries reached, marking server as offline');
        onOffline();
      } else {
        ws?.close();
        reconnectTimeout = setTimeout(() => {
          connect(onMessage, onOffline, onOnline);
        }, RECONNECT_INTERVAL);
      }
    }
  }, INITIAL_TIMEOUT);

  ws.onopen = () => {
    if (currentConnectionId !== connectionId) {
      ws?.close();
      return;
    }

    console.log('[HMR] Connected to server');
    initialRetryCount = 0;
    isConnecting = false;
    useCustomAppStore.getState().resetHmrRetry();
    useCustomAppStore.getState().setHmrConnected(true);
    useCustomAppStore.getState().setHmrError(null);

    const wasOffline = useCustomAppStore.getState().devServerOffline;
    if (wasOffline) {
      onOnline();
    }
    useCustomAppStore.getState().setDevServerOffline(false);
    cleanup();

    syncAppsOnConnect().catch(err => {
      console.warn('[HMR] Failed to sync apps:', err);
    });
  };

  ws.onmessage = event => {
    try {
      const message: HMRMessage = JSON.parse(event.data);
      console.log(`[HMR] Received ${message.type} for ${message.appId}`);
      onMessage(message);
    } catch (err) {
      console.error('[HMR] Failed to parse message:', err);
    }
  };

  ws.onclose = event => {
    if (currentConnectionId !== connectionId) return;

    console.log(`[HMR] Disconnected from server (code: ${event.code})`);
    ws = null;
    isConnecting = false;
    useCustomAppStore.getState().setHmrConnected(false);
    cleanup();

    reconnectTimeout = setTimeout(() => {
      connect(onMessage, onOffline, onOnline);
    }, RECONNECT_INTERVAL);
  };

  ws.onerror = err => {
    if (currentConnectionId !== connectionId) return;
    console.error('[HMR] WebSocket error:', err);
    useCustomAppStore.getState().setHmrError('Connection failed');
  };

  return ws;
}

function disconnect(): void {
  cleanup();
  if (ws) {
    ws.close();
    ws = null;
  }
  if (bc) {
    bc.close();
    bc = null;
  }
}

export function useCustomAppHMR(callbacksArg: HMRCallbacks): void {
  const callbackRef = useRef(callbacksArg);
  const { notify } = useNotifications();

  useEffect(() => {
    callbackRef.current = callbacksArg;
  }, [callbacksArg]);

  const handleMessage = useCallback(
    (message: HMRMessage) => {
      switch (message.type) {
        case 'reload': {
          const appId = message.appId;
          const appState = useCustomAppStore.getState().mountedApps[appId];

          if (
            appState?.instance &&
            typeof (appState.instance as { unmount: () => void }).unmount === 'function'
          ) {
            try {
              (appState.instance as { unmount: () => void }).unmount();
            } catch (e) {
              console.warn(`[HMR] Error unmounting ${appId}:`, e);
            }
          }

          const container = document.getElementById(`app-container-${appId}`);
          if (container) {
            container.innerHTML = '';
          }

          useCustomAppStore.getState().setAppLoading(appId);

          callbacks.forEach(cb => {
            try {
              cb.onReload(appId);
            } catch (err) {
              console.error('[HMR] Callback error:', err);
            }
          });
          break;
        }

        case 'app-registered': {
          if (message.manifest) {
            console.log(`[HMR] App registered: ${message.manifest.id}`);

            const alreadyRegistered =
              !!useCustomAppStore.getState().registeredApps[message.manifest.id];

            clearManifestCache();
            updateManifestCache(message.manifest);
            useCustomAppStore.getState().registerApp(message.manifest);
            useDesktopStore.getState().handleCustomAppRegistered?.(message.manifest);

            if (!alreadyRegistered) {
              notify('New App Available', `${message.manifest.name} is now available`, {
                fcIcon: 'FcApproval',
              });
            }
            // Only broadcast to other tabs if this came from WebSocket (not from another tab)
            if (!(message as HMRMessage & { _fromBroadcast?: boolean })._fromBroadcast) {
              broadcastToTabs(message);
            }
          }
          break;
        }

        case 'app-unregistered': {
          const appId = message.appId;
          console.log(`[HMR] App unregistered: ${appId}`);
          clearManifestCache();
          removeFromManifestCache(appId);
          useCustomAppStore.getState().unregisterApp(appId);
          useDesktopStore.getState().handleCustomAppUnregistered?.(appId);
          // Only broadcast to other tabs if this came from WebSocket (not from another tab)
          if (!(message as HMRMessage & { _fromBroadcast?: boolean })._fromBroadcast) {
            broadcastToTabs(message);
          }
          break;
        }

        case 'app-error': {
          console.error(`[HMR] App error: ${message.appId} - ${message.error}`);
          notify('App Error', message.error || 'Unknown error', { fcIcon: 'FcCancel' });
          break;
        }
      }
    },
    [notify],
  );

  const handleOffline = useCallback(() => {
    useCustomAppStore.getState().setDevServerOffline(true);
    notify(
      'Development Server Offline',
      'HMR is disabled. Changes will not be applied until the server reconnects.',
      { fcIcon: 'FcDoNotInsert' },
    );
  }, [notify]);

  const handleOnline = useCallback(() => {
    notify('HMR Reconnected', 'Hot module replacement is now active', { fcIcon: 'FcApproval' });
  }, [notify]);

  useEffect(() => {
    // Guard: HMR only runs in Docker runtime
    // Browser runtime (GitHub Pages, Netlify, etc.) should never attempt HMR
    if (getRuntime() === 'browser') {
      console.log('[HMR] Skipping: not running in Docker');
      return;
    }

    if (!isDocker() || !isDev()) {
      return;
    }

    let cancelled = false;

    callbacks.add(callbackRef.current);

    if (!isConnected && !endpointCheckInProgress) {
      endpointCheckInProgress = true;
      checkHMREndpointExists()
        .then(exists => {
          endpointCheckInProgress = false;
          if (cancelled || !exists) {
            if (!exists) {
              console.warn('[HMR] HMR endpoint not available, skipping WebSocket connection');
            }
            return;
          }
          isConnected = true;
          setupBroadcastChannel(handleMessage);
          connect(handleMessage, handleOffline, handleOnline);
        })
        .catch(() => {
          endpointCheckInProgress = false;
        });
    }

    return () => {
      cancelled = true;
      callbacks.delete(callbackRef.current);

      if (callbacks.size === 0) {
        isConnected = false;
        disconnect();
      }
    };
  }, [handleMessage, handleOffline, handleOnline]);
}

export function useCustomAppLifecycle(): void {
  const { notify } = useNotifications();

  const handleAppRegistered = useCallback(
    (manifest: CustomAppManifest) => {
      useDesktopStore.getState().handleCustomAppRegistered?.(manifest);
      notify('New App Available', `${manifest.name} is now available`, { fcIcon: 'FcApproval' });
    },
    [notify],
  );

  const handleAppUnregistered = useCallback((appId: string) => {
    useDesktopStore.getState().handleCustomAppUnregistered?.(appId);
  }, []);

  useCustomAppHMR({
    onReload: () => {},
    onRegistered: handleAppRegistered,
    onUnregistered: handleAppUnregistered,
  });
}
