// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { setupDesktopTest } from '@/Shared/Testing/Utils/setupDesktopTest';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';

const localStorageMock = setupDesktopTest();

vi.mock('@shared/Constants/Animations', () => ({
  randomWindowPosition: () => ({ x: 100, y: 200 }),
  panelVariants: {},
}));

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const { useOpenApp } = await import('./useOpenApp');

describe('useOpenApp', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should open a window with app metadata when a known appId is provided', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('notepad'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows).toHaveLength(1);
    expect(windows[0].title).toBe('Notepad');
    expect(windows[0].content).toBe('notepad');
  });

  it('should use a capitalised appId as title when the appId is unknown', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('unknown'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].title).toBe('Unknown');
  });

  it('should pass contentData to the window', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());
    const contentData = { initialFolderId: 'folder-1' };

    // Act
    act(() => result.current('files', { contentData }));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].contentData).toEqual(contentData);
  });

  it('should use the provided position instead of a random one', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('notepad', { position: { x: 50, y: 75 } }));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].x).toBe(50);
    expect(windows[0].y).toBe(75);
  });

  it('should pass iconColor from app definition', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('linkedin'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].iconColor).toBe('#0A66C2');
  });

  it('should have undefined iconColor when app does not define it', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('notepad'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].iconColor).toBeUndefined();
  });

  it('should set minWidth/minHeight to undefined when app defines minWidth: false', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('calendar'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].minWidth).toBeUndefined();
    expect(windows[0].minHeight).toBeUndefined();
  });

  it('should use provided minWidth/minHeight when app defines numeric values', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('pdf'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].minWidth).toBe(640);
    expect(windows[0].minHeight).toBe(480);
  });

  it('should use default dimensions when app does not define minWidth/minHeight', () => {
    // Arrange
    const { result } = renderHook(() => useOpenApp());

    // Act
    act(() => result.current('linkedin'));

    // Assert
    const windows = useDesktopStore.getState().windows;
    expect(windows[0].minWidth).toBeGreaterThan(0);
    expect(windows[0].minHeight).toBeGreaterThan(0);
  });

  describe('multipleWindow behavior', () => {
    it('should focus existing window when app does not have multipleWindow and window is already open', () => {
      // Arrange
      const { result } = renderHook(() => useOpenApp());

      // Open first window
      act(() => result.current('notepad'));
      const windows1 = useDesktopStore.getState().windows;
      expect(windows1).toHaveLength(1);
      const firstWindowId = windows1[0].id;

      // Act - try to open second window for same app
      act(() => result.current('notepad'));

      // Assert - should still have only one window
      const windows2 = useDesktopStore.getState().windows;
      expect(windows2).toHaveLength(1);
      expect(windows2[0].id).toBe(firstWindowId);
    });

    it('should open new window when app has multipleWindow: true', () => {
      // Arrange
      const { result } = renderHook(() => useOpenApp());

      // Open first files window
      act(() => result.current('files'));
      const windows1 = useDesktopStore.getState().windows;
      expect(windows1).toHaveLength(1);

      // Act - open second files window (files has multipleWindow: true)
      act(() => result.current('files'));

      // Assert - should have two windows
      const windows2 = useDesktopStore.getState().windows;
      expect(windows2).toHaveLength(2);
      expect(windows2[0].content).toBe('files');
      expect(windows2[1].content).toBe('files');
    });

    it('should open new window with different contentData when app has multipleWindow: true', () => {
      // Arrange
      const { result } = renderHook(() => useOpenApp());

      // Open first files window
      act(() => result.current('files', { contentData: { initialFolderId: 'folder-1' } }));
      const windows1 = useDesktopStore.getState().windows;
      expect(windows1).toHaveLength(1);
      expect(windows1[0].contentData?.initialFolderId).toBe('folder-1');

      // Act - open second files window with different folder
      act(() => result.current('files', { contentData: { initialFolderId: 'folder-2' } }));

      // Assert - should have two windows with different contentData
      const windows2 = useDesktopStore.getState().windows;
      expect(windows2).toHaveLength(2);
      expect(windows2[0].contentData?.initialFolderId).toBe('folder-1');
      expect(windows2[1].contentData?.initialFolderId).toBe('folder-2');
    });
  });
});
