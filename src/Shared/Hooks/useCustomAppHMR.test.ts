// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCustomAppHMR, resetHMRState } from './useCustomAppHMR';
import * as getRuntime from '@shared/Utils/getRuntime';

type MockWebSocket = {
  url: string;
  readyState: number;
  onopen: (() => void) | null;
  onclose: ((event: { code: number }) => void) | null;
  onerror: ((error: unknown) => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  close: () => void;
  send: (data: string) => void;
};

const mockWebSocketInstances: MockWebSocket[] = [];
let mockBroadcastChannelInstances: {
  onmessage: ((event: { data: unknown }) => void) | null;
  postMessage: (data: unknown) => void;
  close: () => void;
}[] = [];

const originalWebSocket = global.WebSocket;
const originalBroadcastChannel = global.BroadcastChannel;
const originalFetch = global.fetch;

vi.mock('@shared/Utils/getRuntime', () => ({
  isDocker: vi.fn(),
  isDev: vi.fn(),
  getRuntime: vi.fn(),
}));

vi.mock('@/Presentation/Store/customAppStore', () => {
  const mockState = {
    mountedApps: {},
    registeredApps: {},
    hmrConnected: false,
    hmrError: null,
    devServerOffline: false,
    hmrRetryCount: 0,
    setHmrConnected: vi.fn(),
    setHmrError: vi.fn(),
    setDevServerOffline: vi.fn(),
    resetHmrRetry: vi.fn(),
    registerApp: vi.fn(),
    unregisterApp: vi.fn(),
    setAppLoading: vi.fn(),
  };

  const useCustomAppStore = Object.assign(
    vi.fn((selector?: (state: typeof mockState) => unknown) => {
      return selector ? selector(mockState) : mockState;
    }),
    {
      getState: vi.fn(() => mockState),
    },
  );

  return {
    useCustomAppStore,
  };
});

vi.mock('@/Presentation/Store/desktopStore', () => ({
  useDesktopStore: vi.fn(() => ({
    getState: () => ({
      handleCustomAppRegistered: vi.fn(),
      handleCustomAppUnregistered: vi.fn(),
    }),
    subscribe: vi.fn(() => vi.fn()),
    isFsReady: true,
  })),
}));

vi.mock('@/Presentation/Hooks/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    notify: vi.fn(),
  })),
}));

vi.mock('@shared/Constants/customApps', () => ({
  fetchAppManifest: vi.fn(),
  updateManifestCache: vi.fn(),
  removeFromManifestCache: vi.fn(),
  clearManifestCache: vi.fn(),
  syncWithServer: vi.fn(),
}));

function createMockWebSocket(): typeof WebSocket {
  const MockWS = class {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;

    url: string;
    readyState: number;
    onopen: (() => void) | null = null;
    onclose: ((event: { code: number }) => void) | null = null;
    onerror: ((error: unknown) => void) | null = null;
    onmessage: ((event: { data: string }) => void) | null = null;

    constructor(url: string) {
      this.url = url;
      this.readyState = MockWS.CONNECTING;
      mockWebSocketInstances.push(this as unknown as MockWebSocket);
    }

    close() {
      this.readyState = MockWS.CLOSED;
    }

    send(_data: string) {}
  } as unknown as typeof WebSocket;

  return MockWS;
}

function createMockBroadcastChannel(): typeof BroadcastChannel {
  return class {
    name: string;
    onmessage: ((event: { data: unknown }) => void) | null = null;

    constructor(name: string) {
      this.name = name;
      mockBroadcastChannelInstances.push({
        onmessage: null,
        postMessage: vi.fn(),
        close: vi.fn(),
      });
    }

    postMessage(data: unknown) {
      mockBroadcastChannelInstances.forEach(bc => {
        bc.onmessage?.({ data });
      });
    }

    close() {}
  } as unknown as typeof BroadcastChannel;
}

describe('useCustomAppHMR', () => {
  const originalSetTimeout = global.setTimeout;
  const originalClearTimeout = global.clearTimeout;

  beforeEach(() => {
    vi.clearAllMocks();
    mockWebSocketInstances.length = 0;
    mockBroadcastChannelInstances = [];

    // Reset module-level state
    resetHMRState();

    global.WebSocket = createMockWebSocket();
    global.BroadcastChannel = createMockBroadcastChannel();
    global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    global.WebSocket = originalWebSocket;
    global.BroadcastChannel = originalBroadcastChannel;
    global.setTimeout = originalSetTimeout;
    global.clearTimeout = originalClearTimeout;
    global.fetch = originalFetch;
  });

  describe('WebSocket connection guard', () => {
    it('should NOT connect to WebSocket when isDocker() returns false', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
    });

    it('should NOT connect to WebSocket when isDev() returns false', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
    });

    it('should NOT connect to WebSocket when both isDocker() and isDev() return false', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
    });

    it('should connect to WebSocket when isDocker() AND isDev() return true AND HMR endpoint exists', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(1);
      expect(mockWebSocketInstances[0].url).toContain('/api/hmr');
    });

    it('should NOT connect to WebSocket when HMR endpoint does not exist', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
    });

    it('should NOT connect to WebSocket when HMR endpoint returns 404', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(0);
    });

    it('should setup BroadcastChannel when connected', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockBroadcastChannelInstances).toHaveLength(1);
    });
  });

  describe('WebSocket lifecycle', () => {
    it('should call onReload callback when reload message is received', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      const onReload = vi.fn();
      renderHook(() => useCustomAppHMR({ onReload }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const ws = mockWebSocketInstances[0];
      expect(ws).toBeDefined();

      act(() => {
        ws.readyState = WebSocket.OPEN;
        ws.onopen?.();
      });

      const reloadMessage = JSON.stringify({
        type: 'reload',
        appId: 'test-app',
        timestamp: Date.now(),
      });

      act(() => {
        ws.onmessage?.({ data: reloadMessage });
      });

      expect(onReload).toHaveBeenCalledWith('test-app');
    });

    it('should cleanup WebSocket on unmount', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      const { unmount } = renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(1);
      const ws = mockWebSocketInstances[0];

      unmount();

      expect(ws.readyState).toBe(WebSocket.CLOSED);
    });

    it('should not attempt reconnection when guard blocks connection', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);

      const { unmount } = renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      unmount();

      expect(mockWebSocketInstances).toHaveLength(0);
    });
  });

  describe('error handling', () => {
    it('should handle WebSocket error gracefully', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      const setHmrError = vi.fn();
      const { useCustomAppStore } = await import('@/Presentation/Store/customAppStore');

      const mockState = {
        mountedApps: {},
        registeredApps: {},
        hmrConnected: false,
        hmrError: null,
        devServerOffline: false,
        hmrRetryCount: 0,
        setHmrConnected: vi.fn(),
        setHmrError,
        setDevServerOffline: vi.fn(),
        resetHmrRetry: vi.fn(),
        registerApp: vi.fn(),
        unregisterApp: vi.fn(),
        setAppLoading: vi.fn(),
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (useCustomAppStore as any).mockImplementation((selector?: (state: unknown) => unknown) => {
        return selector ? selector(mockState) : mockState;
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (useCustomAppStore as any).getState = () => mockState;

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const ws = mockWebSocketInstances[0];

      act(() => {
        ws.onerror?.(new Error('Connection failed'));
      });

      expect(setHmrError).toHaveBeenCalledWith('Connection failed');
    });

    it('should handle WebSocket close and attempt reconnection', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      const ws = mockWebSocketInstances[0];

      act(() => {
        ws.readyState = WebSocket.OPEN;
        ws.onopen?.();
      });

      act(() => {
        ws.onclose?.({ code: 1000 });
      });

      vi.advanceTimersByTime(2000);

      expect(mockWebSocketInstances).toHaveLength(2);
    });
  });

  describe('multiple hook instances', () => {
    it('should share a single WebSocket connection across multiple hook instances', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      const { rerender } = renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(1);

      rerender();

      expect(mockWebSocketInstances).toHaveLength(1);
    });

    it('should cleanup WebSocket only when last hook unmounts', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      // First hook instance
      const { unmount: unmount1 } = renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      // One WebSocket created
      expect(mockWebSocketInstances).toHaveLength(1);

      // Second hook instance - will share the connection
      const { unmount: unmount2 } = renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      // Still only 1 WebSocket (shared)
      expect(mockWebSocketInstances).toHaveLength(1);

      // Unmount first hook - connection should remain for second hook
      unmount1();

      // Unmount second hook - now connection should be cleaned up
      unmount2();

      // WebSocket was closed after all hooks unmounted
      expect(mockWebSocketInstances[0].readyState).toBe(WebSocket.CLOSED);
    });
  });

  describe('production safety', () => {
    it('should never attempt WebSocket connection in production browser environment', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      const logSpy = vi.spyOn(console, 'log');

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
      expect(logSpy).toHaveBeenCalledWith('[HMR] Skipping: not running in Docker');
    });

    it('should not call store methods when guard prevents connection', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);

      const setHmrConnected = vi.fn();
      const { useCustomAppStore } = await import('@/Presentation/Store/customAppStore');

      const mockState = {
        mountedApps: {},
        registeredApps: {},
        hmrConnected: false,
        hmrError: null,
        devServerOffline: false,
        hmrRetryCount: 0,
        setHmrConnected,
        setHmrError: vi.fn(),
        setDevServerOffline: vi.fn(),
        resetHmrRetry: vi.fn(),
        registerApp: vi.fn(),
        unregisterApp: vi.fn(),
        setAppLoading: vi.fn(),
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (useCustomAppStore as any).mockImplementation((selector?: (state: unknown) => unknown) => {
        return selector ? selector(mockState) : mockState;
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (useCustomAppStore as any).getState = () => mockState;

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(setHmrConnected).not.toHaveBeenCalled();
    });

    it('should NOT connect when HMR endpoint returns 200 (static hosting scenario)', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      // 200 should NOT be accepted (GitHub Pages returns 200 for all paths)
      expect(mockWebSocketInstances).toHaveLength(0);
    });

    it('should log warning when HMR endpoint is not available', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const warnSpy = vi.spyOn(console, 'warn');

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(warnSpy).toHaveBeenCalledWith(
        '[HMR] HMR endpoint not available, skipping WebSocket connection',
      );
    });
  });

  describe('browser runtime guard (production web)', () => {
    it('should NOT connect when runtime is browser (GitHub Pages, Netlify, etc.)', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      const logSpy = vi.spyOn(console, 'log');

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
      expect(logSpy).toHaveBeenCalledWith('[HMR] Skipping: not running in Docker');
    });

    it('should NOT attempt endpoint check when runtime is browser', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
      global.fetch = fetchSpy;

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      // Should NOT call fetch when browser runtime
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(mockWebSocketInstances).toHaveLength(0);
    });

    it('should NOT connect in browser runtime even if flags suggest Docker', () => {
      // Edge case: flags are wrong (cached SW, etc.) but runtime is correctly detected
      vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true); // Wrong flag
      vi.mocked(getRuntime.isDev).mockReturnValue(true); // Wrong flag

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
    });

    it('should NOT connect in electron runtime (desktop app)', () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('electron');
      vi.mocked(getRuntime.isDocker).mockReturnValue(false);
      vi.mocked(getRuntime.isDev).mockReturnValue(false);

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      expect(mockWebSocketInstances).toHaveLength(0);
      expect(mockBroadcastChannelInstances).toHaveLength(0);
    });

    it('should ONLY connect in Docker runtime with valid HMR endpoint', async () => {
      vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
      vi.mocked(getRuntime.isDocker).mockReturnValue(true);
      vi.mocked(getRuntime.isDev).mockReturnValue(true);
      // Docker HMR server returns 426 (Upgrade Required)
      global.fetch = vi.fn().mockResolvedValue(new Response(null, { status: 426 }));

      renderHook(() => useCustomAppHMR({ onReload: vi.fn() }));

      await act(async () => {
        await vi.runAllTimersAsync();
      });

      expect(mockWebSocketInstances).toHaveLength(1);
    });
  });
});
