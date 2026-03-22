import { useEffect, useRef, useCallback } from 'react';

interface HMRMessage {
  type: 'reload' | 'update';
  appId: string;
  timestamp: number;
}

type AppReloadCallback = (appId: string) => void;

const callbacks = new Set<AppReloadCallback>();
let ws: WebSocket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAY = 2000;

function getWebSocketUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // In development, connect to API server directly (port 3001)
  // In production, use the same host (nginx proxies /api/*)
  const isDev = import.meta.env.DEV;
  const host = isDev ? 'localhost:3001' : window.location.host;
  return `${protocol}//${host}/api/hmr`;
}

function connect(onMessage: (data: HMRMessage) => void): WebSocket {
  const url = getWebSocketUrl();

  ws = new WebSocket(url);

  ws.onopen = () => {
    console.log('[HMR] Connected to server');
    reconnectAttempts = 0;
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

  ws.onclose = () => {
    console.log('[HMR] Disconnected from server');
    ws = null;

    // Attempt reconnection
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts++;
      console.log(
        `[HMR] Reconnecting in ${RECONNECT_DELAY}ms (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`,
      );
      setTimeout(() => connect(onMessage), RECONNECT_DELAY);
    } else {
      console.warn('[HMR] Max reconnection attempts reached');
    }
  };

  ws.onerror = err => {
    console.error('[HMR] WebSocket error:', err);
  };

  return ws;
}

function disconnect(): void {
  if (ws) {
    ws.close();
    ws = null;
  }
}

export function useDynamicAppHMR(onAppReload: AppReloadCallback): void {
  const callbackRef = useRef(onAppReload);
  callbackRef.current = onAppReload;

  const handleMessage = useCallback((message: HMRMessage) => {
    callbacks.forEach(cb => {
      try {
        cb(message.appId);
      } catch (err) {
        console.error('[HMR] Callback error:', err);
      }
    });
  }, []);

  useEffect(() => {
    callbacks.add(callbackRef.current);

    // Connect if not already connected
    if (!ws || ws.readyState === WebSocket.CLOSED) {
      connect(handleMessage);
    }

    return () => {
      callbacks.delete(callbackRef.current);

      // Disconnect if no more callbacks
      if (callbacks.size === 0) {
        disconnect();
      }
    };
  }, [handleMessage]);
}
