import { useEffect, useRef, useCallback } from 'react';
import { useDynamicAppStore } from '@/Presentation/Store/dynamicAppStore';
import { useDesktopStore } from '@/Presentation/Store/desktopStore';
import { useNotifications } from '@/Presentation/Hooks/useNotifications';
import type { DynamicAppManifest } from '@shared/Constants/dynamicApps';

interface HMRMessage {
  type: 'reload' | 'app-registered' | 'app-unregistered' | 'app-error';
  appId: string;
  timestamp: number;
  manifest?: DynamicAppManifest;
  error?: string;
}

type AppReloadCallback = (appId: string) => void;
type AppRegisteredCallback = (manifest: DynamicAppManifest) => void;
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

const INITIAL_TIMEOUT = 10000;
const RECONNECT_INTERVAL = 2000;
const MAX_INITIAL_RETRIES = 5;
let initialRetryCount = 0;

function getWebSocketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const isDev = import.meta.env.DEV;
  const host = isDev ? 'localhost:3001' : window.location.host;
  return `${protocol}//${host}/api/hmr`;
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

function connect(
  onMessage: (data: HMRMessage) => void,
  onOffline: () => void,
  onOnline: () => void,
): WebSocket | null {
  // Prevent multiple simultaneous connections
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
    useDynamicAppStore.getState().resetHmrRetry();
    useDynamicAppStore.getState().setHmrConnected(true);
    useDynamicAppStore.getState().setHmrError(null);

    const wasOffline = useDynamicAppStore.getState().devServerOffline;
    if (wasOffline) {
      onOnline();
    }
    useDynamicAppStore.getState().setDevServerOffline(false);
    cleanup();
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
    useDynamicAppStore.getState().setHmrConnected(false);
    cleanup();

    // Reconnect after interval
    reconnectTimeout = setTimeout(() => {
      connect(onMessage, onOffline, onOnline);
    }, RECONNECT_INTERVAL);
  };

  ws.onerror = err => {
    if (currentConnectionId !== connectionId) return;
    console.error('[HMR] WebSocket error:', err);
    useDynamicAppStore.getState().setHmrError('Connection failed');
  };

  return ws;
}

function disconnect(): void {
  cleanup();
  if (ws) {
    ws.close();
    ws = null;
  }
}

export function useDynamicAppHMR(callbacksArg: HMRCallbacks): void {
  const callbackRef = useRef(callbacksArg);
  const { notify } = useNotifications();
  const connectedRef = useRef(false);

  useEffect(() => {
    callbackRef.current = callbacksArg;
  }, [callbacksArg]);

  const handleMessage = useCallback(
    (message: HMRMessage) => {
      switch (message.type) {
        case 'reload': {
          const appId = message.appId;
          const appState = useDynamicAppStore.getState().mountedApps[appId];

          // Unmount Vue instance if exists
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

          // Clear container
          const container = document.getElementById(`app-container-${appId}`);
          if (container) {
            container.innerHTML = '';
          }

          // Clean up scripts
          document.querySelectorAll(`script[src*="/dist-apps/${appId}/"]`).forEach(s => s.remove());
          document.querySelectorAll(`script[id^="app-script-${appId}"]`).forEach(s => s.remove());

          // Reset loading state
          useDynamicAppStore.getState().setAppLoading(appId);

          // Notify listeners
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
            useDynamicAppStore.getState().registerApp(message.manifest);
            useDesktopStore.getState().handleDynamicAppRegistered?.(message.manifest);
            notify('New App Available', `${message.manifest.name} is now available`, {
              fcIcon: 'FcApproval',
            });
          }
          break;
        }

        case 'app-unregistered': {
          const appId = message.appId;
          console.log(`[HMR] App unregistered: ${appId}`);
          useDynamicAppStore.getState().unregisterApp(appId);
          useDesktopStore.getState().handleDynamicAppUnregistered?.(appId);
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
    useDynamicAppStore.getState().setDevServerOffline(true);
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
    callbacks.add(callbackRef.current);

    // Only connect once
    if (!connectedRef.current) {
      connectedRef.current = true;
      connect(handleMessage, handleOffline, handleOnline);
    }

    return () => {
      callbacks.delete(callbackRef.current);

      // Only disconnect if no more callbacks
      if (callbacks.size === 0) {
        connectedRef.current = false;
        disconnect();
      }
    };
  }, [handleMessage, handleOffline, handleOnline]);
}

export function useDynamicAppLifecycle(): void {
  const { notify } = useNotifications();

  const handleAppRegistered = useCallback(
    (manifest: DynamicAppManifest) => {
      useDesktopStore.getState().handleDynamicAppRegistered?.(manifest);
      notify('New App Available', `${manifest.name} is now available`, { fcIcon: 'FcApproval' });
    },
    [notify],
  );

  const handleAppUnregistered = useCallback((appId: string) => {
    useDesktopStore.getState().handleDynamicAppUnregistered?.(appId);
  }, []);

  useDynamicAppHMR({
    onReload: () => {},
    onRegistered: handleAppRegistered,
    onUnregistered: handleAppUnregistered,
  });
}
