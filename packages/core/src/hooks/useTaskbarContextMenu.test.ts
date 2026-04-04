// @vitest-environment jsdom
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTaskbarContextMenu } from './useTaskbarContextMenu';

describe('useTaskbarContextMenu', () => {
  const createMockEvent = (clientX: number, clientY: number) => {
    const event = {
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      clientX,
      clientY,
    } as unknown as React.MouseEvent;
    return event;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('should start with no active menu', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());

      expect(result.current.activeMenu).toBeNull();
      expect(result.current.windowMenuOpened).toBe(false);
      expect(result.current.panelMenuOpened).toBe(false);
      expect(result.current.launcherMenuOpened).toBe(false);
      expect(result.current.targetWindowId).toBeNull();
      expect(result.current.position).toEqual({ x: 0, y: 0 });
    });
  });

  describe('openWindowMenu', () => {
    it('should set activeMenu to window and store windowId', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(100, 200);

      act(() => {
        result.current.openWindowMenu(event, 'window-1');
      });

      expect(result.current.activeMenu).toBe('window');
      expect(result.current.windowMenuOpened).toBe(true);
      expect(result.current.panelMenuOpened).toBe(false);
      expect(result.current.launcherMenuOpened).toBe(false);
      expect(result.current.targetWindowId).toBe('window-1');
      expect(result.current.position).toEqual({ x: 100, y: 200 - 8 });
      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    });

    it('should use default offset of -8', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(50, 100);

      act(() => {
        result.current.openWindowMenu(event, 'window-2');
      });

      expect(result.current.position.y).toBe(92);
    });
  });

  describe('openPanelMenu', () => {
    it('should set activeMenu to panel', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(150, 300);

      act(() => {
        result.current.openPanelMenu(event);
      });

      expect(result.current.activeMenu).toBe('panel');
      expect(result.current.windowMenuOpened).toBe(false);
      expect(result.current.panelMenuOpened).toBe(true);
      expect(result.current.launcherMenuOpened).toBe(false);
      expect(result.current.targetWindowId).toBeNull();
      expect(result.current.position).toEqual({ x: 150, y: 300 - 8 });
      expect(event.preventDefault).toHaveBeenCalled();
    });
  });

  describe('openLauncherMenu', () => {
    it('should set activeMenu to launcher', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(200, 400);

      act(() => {
        result.current.openLauncherMenu(event);
      });

      expect(result.current.activeMenu).toBe('launcher');
      expect(result.current.windowMenuOpened).toBe(false);
      expect(result.current.panelMenuOpened).toBe(false);
      expect(result.current.launcherMenuOpened).toBe(true);
      expect(result.current.targetWindowId).toBeNull();
      expect(result.current.position).toEqual({ x: 200, y: 400 });
      expect(event.preventDefault).toHaveBeenCalled();
      expect(event.stopPropagation).toHaveBeenCalled();
    });
  });

  describe('closeMenu', () => {
    it('should close the active menu', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(100, 200);

      act(() => {
        result.current.openWindowMenu(event, 'window-1');
      });
      expect(result.current.activeMenu).toBe('window');

      act(() => {
        result.current.closeMenu();
      });

      expect(result.current.activeMenu).toBeNull();
      expect(result.current.windowMenuOpened).toBe(false);
    });

    it('should preserve position and targetWindowId when closing', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const event = createMockEvent(100, 200);

      act(() => {
        result.current.openWindowMenu(event, 'window-1');
      });

      act(() => {
        result.current.closeMenu();
      });

      expect(result.current.position).toEqual({ x: 100, y: 192 });
      expect(result.current.targetWindowId).toBe('window-1');
    });
  });

  describe('unified state behavior', () => {
    it('should automatically close previous menu when opening a new one', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const windowEvent = createMockEvent(100, 200);
      const panelEvent = createMockEvent(150, 300);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'window-1');
      });
      expect(result.current.activeMenu).toBe('window');
      expect(result.current.windowMenuOpened).toBe(true);

      act(() => {
        result.current.openPanelMenu(panelEvent);
      });

      expect(result.current.activeMenu).toBe('panel');
      expect(result.current.windowMenuOpened).toBe(false);
      expect(result.current.panelMenuOpened).toBe(true);
    });

    it('should switch from panel to launcher correctly', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const panelEvent = createMockEvent(100, 200);
      const launcherEvent = createMockEvent(50, 100);

      act(() => {
        result.current.openPanelMenu(panelEvent);
      });
      expect(result.current.panelMenuOpened).toBe(true);

      act(() => {
        result.current.openLauncherMenu(launcherEvent);
      });

      expect(result.current.panelMenuOpened).toBe(false);
      expect(result.current.launcherMenuOpened).toBe(true);
      expect(result.current.activeMenu).toBe('launcher');
    });

    it('should switch from launcher to window correctly', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const launcherEvent = createMockEvent(100, 200);
      const windowEvent = createMockEvent(150, 300);

      act(() => {
        result.current.openLauncherMenu(launcherEvent);
      });
      expect(result.current.launcherMenuOpened).toBe(true);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'win-1');
      });

      expect(result.current.launcherMenuOpened).toBe(false);
      expect(result.current.windowMenuOpened).toBe(true);
      expect(result.current.activeMenu).toBe('window');
      expect(result.current.targetWindowId).toBe('win-1');
    });

    it('should update position when switching between menus', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const windowEvent = createMockEvent(100, 200);
      const launcherEvent = createMockEvent(300, 400);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'win-1');
      });
      expect(result.current.position).toEqual({ x: 100, y: 192 });

      act(() => {
        result.current.openLauncherMenu(launcherEvent);
      });

      expect(result.current.position).toEqual({ x: 300, y: 400 });
    });

    it('should clear targetWindowId when switching from window to non-window menu', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());
      const windowEvent = createMockEvent(100, 200);
      const panelEvent = createMockEvent(150, 300);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'win-1');
      });
      expect(result.current.targetWindowId).toBe('win-1');

      act(() => {
        result.current.openPanelMenu(panelEvent);
      });

      expect(result.current.targetWindowId).toBeNull();
    });
  });

  describe('event handling', () => {
    it('should call preventDefault on all open functions', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());

      const windowEvent = createMockEvent(100, 200);
      const panelEvent = createMockEvent(150, 300);
      const launcherEvent = createMockEvent(200, 400);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'win-1');
      });
      expect(windowEvent.preventDefault).toHaveBeenCalled();

      act(() => {
        result.current.openPanelMenu(panelEvent);
      });
      expect(panelEvent.preventDefault).toHaveBeenCalled();

      act(() => {
        result.current.openLauncherMenu(launcherEvent);
      });
      expect(launcherEvent.preventDefault).toHaveBeenCalled();
    });

    it('should call stopPropagation on window and launcher menus', () => {
      const { result } = renderHook(() => useTaskbarContextMenu());

      const windowEvent = createMockEvent(100, 200);
      const panelEvent = createMockEvent(150, 300);
      const launcherEvent = createMockEvent(200, 400);

      act(() => {
        result.current.openWindowMenu(windowEvent, 'win-1');
      });
      expect(windowEvent.stopPropagation).toHaveBeenCalled();

      act(() => {
        result.current.openPanelMenu(panelEvent);
      });
      expect(panelEvent.stopPropagation).not.toHaveBeenCalled();

      act(() => {
        result.current.openLauncherMenu(launcherEvent);
      });
      expect(launcherEvent.stopPropagation).toHaveBeenCalled();
    });
  });
});
