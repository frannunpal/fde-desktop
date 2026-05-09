import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

// --- Mocks ---

const mockOpenWindow = vi.fn();
const mockFocusWindow = vi.fn();

let mockWindows: { id: string; content: string }[] = [];
let mockCustomApps: { id: string; window: Record<string, unknown> }[] = [];

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({
      openWindow: mockOpenWindow,
      focusWindow: mockFocusWindow,
      get windows() {
        return mockWindows;
      },
      get customApps() {
        return mockCustomApps;
      },
    }),
  ),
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
    mockWindows = [];
    mockCustomApps = [];
    mockRegistryEntry = undefined;
  });

  describe('singleWindow behavior', () => {
    it('opens a new window when no existing window for that app', () => {
      // Arrange
      mockWindows = [];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('settings'));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledOnce();
      expect(mockFocusWindow).not.toHaveBeenCalled();
    });

    it('focuses existing window for singleWindow app instead of opening new one', () => {
      // Arrange
      mockWindows = [{ id: 'win-1', content: 'settings' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('settings'));

      // Assert
      expect(mockFocusWindow).toHaveBeenCalledWith('win-1');
      expect(mockOpenWindow).not.toHaveBeenCalled();
    });

    it('focuses existing calendar window (singleWindow core app)', () => {
      // Arrange
      mockWindows = [{ id: 'win-cal', content: 'calendar' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('calendar'));

      // Assert
      expect(mockFocusWindow).toHaveBeenCalledWith('win-cal');
      expect(mockOpenWindow).not.toHaveBeenCalled();
    });
  });

  describe('multiWindow behavior (default)', () => {
    it('opens multiple windows for apps without singleWindow', () => {
      // Arrange — one notepad window already open
      mockWindows = [{ id: 'win-1', content: 'notepad' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad'));

      // Assert — opens a second one
      expect(mockOpenWindow).toHaveBeenCalledOnce();
      expect(mockFocusWindow).not.toHaveBeenCalled();
    });

    it('opens multiple windows for pdf app (no singleWindow)', () => {
      // Arrange
      mockWindows = [{ id: 'win-pdf', content: 'pdf' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('pdf'));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledOnce();
      expect(mockFocusWindow).not.toHaveBeenCalled();
    });
  });

  describe('registryEntry singleWindow', () => {
    it('respects singleWindow from registry entry for user-registered apps', () => {
      // Arrange
      mockRegistryEntry = { singleWindow: true, appName: 'My App' };
      mockWindows = [{ id: 'win-custom', content: 'my-app' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-app'));

      // Assert
      expect(mockFocusWindow).toHaveBeenCalledWith('win-custom');
      expect(mockOpenWindow).not.toHaveBeenCalled();
    });

    it('allows multiple windows for registry apps without singleWindow', () => {
      // Arrange
      mockRegistryEntry = { appName: 'My App' };
      mockWindows = [{ id: 'win-custom', content: 'my-app' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-app'));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledOnce();
      expect(mockFocusWindow).not.toHaveBeenCalled();
    });
  });

  describe('customApp singleWindow', () => {
    it('respects singleWindow from CustomAppManifest', () => {
      // Arrange
      mockCustomApps = [{ id: 'docker-app', window: { singleWindow: true } }];
      mockWindows = [{ id: 'win-docker', content: 'docker-app' }];

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('docker-app'));

      // Assert
      expect(mockFocusWindow).toHaveBeenCalledWith('win-docker');
      expect(mockOpenWindow).not.toHaveBeenCalled();
    });
  });

  describe('window dimensions from registryEntry', () => {
    it('uses registryEntry dimensions when app not in APPS', () => {
      // Arrange
      mockRegistryEntry = {
        appName: 'Custom',
        defaultWidth: 1024,
        defaultHeight: 768,
      };

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-custom-app'));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledWith(
        expect.objectContaining({ width: 1024, height: 768 }),
      );
    });

    it('falls back to adaptiveDimensions when registryEntry has no dimensions', () => {
      // Arrange
      mockRegistryEntry = { appName: 'Custom' };

      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('my-custom-app'));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledWith(
        expect.objectContaining({ width: 800, height: 600 }),
      );
    });
  });

  describe('position option', () => {
    it('uses provided position instead of random', () => {
      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad', { position: { x: 200, y: 300 } }));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledWith(expect.objectContaining({ x: 200, y: 300 }));
    });
  });

  describe('parentId option', () => {
    it('passes parentId to openWindow when provided', () => {
      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad', { parentId: 'parent-window-1' }));

      // Assert
      expect(mockOpenWindow).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 'parent-window-1' }),
      );
    });

    it('does NOT pass parentId when not provided', () => {
      // Act
      const { result } = renderHook(() => useOpenApp());
      act(() => result.current('notepad'));

      // Assert: parentId should be undefined, not a random string
      const callArg = mockOpenWindow.mock.calls[0]?.[0];
      expect(callArg).toBeDefined();
      expect(callArg.parentId).toBeUndefined();
    });
  });
});
