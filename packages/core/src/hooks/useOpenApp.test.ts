import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// --- Mocks ---

const mockModule = vi.hoisted(() => {
  let windows: { id: string; content: string }[] = [];
  let customApps: { id: string; window: Record<string, unknown> }[] = [];
  const openWindow = vi.fn();
  const focusWindow = vi.fn();
  const state = {
    openWindow,
    focusWindow,
    get windows() {
      return windows;
    },
    get customApps() {
      return customApps;
    },
  };
  const useDesktopStore = vi.fn((selector: (s: unknown) => unknown) => selector(state));
  useDesktopStore.getState = () => state;
  return {
    useDesktopStore,
    setWindows: (v: { id: string; content: string }[]) => {
      windows = v;
    },
    setCustomApps: (v: { id: string; window: Record<string, unknown> }[]) => {
      customApps = v;
    },
    openWindow,
    focusWindow,
  };
});

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: mockModule.useDesktopStore,
}));

vi.mock('../constants/Animations', () => ({
  randomWindowPosition: () => ({ x: 100, y: 100 }),
}));

vi.mock('./useAdaptiveDimensions', () => ({
  useAdaptiveDimensions: () => ({
    defaultWidth: 800,
    defaultHeight: 600,
    minWidth: 640,
    minHeight: 480,
  }),
}));

let mockRegistryEntry: Record<string, unknown> | undefined = undefined;

vi.mock('../components/Window/helperRegistry', () => ({
  getRegistryEntry: vi.fn((id: string) => (id ? mockRegistryEntry : undefined)),
}));

// Import after mocks
import { useOpenApp } from './useOpenApp';

// ---

describe('useOpenApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockModule.setWindows([]);
    mockModule.setCustomApps([]);
    mockRegistryEntry = undefined;
  });

  describe('singleWindow behavior', () => {
    it('opens a new window when no existing window for that app', () => {
      mockModule.setWindows([]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('settings'));

      expect(mockModule.openWindow).toHaveBeenCalledOnce();
      expect(mockModule.focusWindow).not.toHaveBeenCalled();
    });

    it('focuses existing window for singleWindow app instead of opening new one', () => {
      mockModule.setWindows([{ id: 'win-1', content: 'settings' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('settings'));

      expect(mockModule.focusWindow).toHaveBeenCalledWith('win-1');
      expect(mockModule.openWindow).not.toHaveBeenCalled();
    });

    it('focuses existing calendar window (singleWindow core app)', () => {
      mockModule.setWindows([{ id: 'win-cal', content: 'calendar' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('calendar'));

      expect(mockModule.focusWindow).toHaveBeenCalledWith('win-cal');
      expect(mockModule.openWindow).not.toHaveBeenCalled();
    });
  });

  describe('multiWindow behavior (default)', () => {
    it('opens multiple windows for apps without singleWindow', () => {
      mockModule.setWindows([{ id: 'win-1', content: 'notepad' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad'));

      expect(mockModule.openWindow).toHaveBeenCalledOnce();
      expect(mockModule.focusWindow).not.toHaveBeenCalled();
    });

    it('opens multiple windows for pdf app (no singleWindow)', () => {
      mockModule.setWindows([{ id: 'win-pdf', content: 'pdf' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('pdf'));

      expect(mockModule.openWindow).toHaveBeenCalledOnce();
      expect(mockModule.focusWindow).not.toHaveBeenCalled();
    });
  });

  describe('registryEntry singleWindow', () => {
    it('respects singleWindow from registry entry for user-registered apps', () => {
      mockRegistryEntry = { singleWindow: true, appName: 'My App' };
      mockModule.setWindows([{ id: 'win-custom', content: 'my-app' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-app'));

      expect(mockModule.focusWindow).toHaveBeenCalledWith('win-custom');
      expect(mockModule.openWindow).not.toHaveBeenCalled();
    });

    it('allows multiple windows for registry apps without singleWindow', () => {
      mockRegistryEntry = { appName: 'My App' };
      mockModule.setWindows([{ id: 'win-custom', content: 'my-app' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-app'));

      expect(mockModule.openWindow).toHaveBeenCalledOnce();
      expect(mockModule.focusWindow).not.toHaveBeenCalled();
    });
  });

  describe('customApp singleWindow', () => {
    it('respects singleWindow from CustomAppManifest', () => {
      mockModule.setCustomApps([{ id: 'docker-app', window: { singleWindow: true } }]);
      mockModule.setWindows([{ id: 'win-docker', content: 'docker-app' }]);

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('docker-app'));

      expect(mockModule.focusWindow).toHaveBeenCalledWith('win-docker');
      expect(mockModule.openWindow).not.toHaveBeenCalled();
    });
  });

  describe('window dimensions from registryEntry', () => {
    it('uses registryEntry dimensions when app not in APPS', () => {
      mockRegistryEntry = { appName: 'Custom', defaultWidth: 1024, defaultHeight: 768 };

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-custom-app'));

      expect(mockModule.openWindow).toHaveBeenCalledWith(
        expect.objectContaining({ width: 1024, height: 768 }),
      );
    });

    it('falls back to adaptiveDimensions when registryEntry has no dimensions', () => {
      mockRegistryEntry = { appName: 'Custom' };

      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-custom-app'));

      expect(mockModule.openWindow).toHaveBeenCalledWith(
        expect.objectContaining({ width: 800, height: 600 }),
      );
    });
  });

  describe('position option', () => {
    it('uses provided position instead of random', () => {
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad', { position: { x: 200, y: 300 } }));

      expect(mockModule.openWindow).toHaveBeenCalledWith(
        expect.objectContaining({ x: 200, y: 300 }),
      );
    });
  });

  describe('parentId option', () => {
    it('passes parentId to openWindow when provided', () => {
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad', { parentId: 'parent-window-1' }));

      expect(mockModule.openWindow).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 'parent-window-1' }),
      );
    });

    it('does NOT pass parentId when not provided', () => {
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad'));

      const callArg = mockModule.openWindow.mock.calls[0]?.[0];
      expect(callArg).toBeDefined();
      expect(callArg.parentId).toBeUndefined();
    });
  });
});
