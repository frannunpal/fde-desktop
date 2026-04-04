// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePdfMenuBarElements } from './usePdfMenuBar';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('usePdfMenuBarElements', () => {
  const mockOnExit = vi.fn();
  const mockSetPickerOpen = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return a menu with File items', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].type).toBe('menu');

    const menu = result.current[0] as {
      type: string;
      label: string;
      items: Array<{ type: string; label: string }>;
    };
    expect(menu.label).toBe('menu.file');
    expect(menu.items).toHaveLength(3);
  });

  it('should have Open item with correct icon', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; icon?: string }>;
    };
    const openItem = menu.items.find(i => i.label === 'actions.open');

    expect(openItem?.type).toBe('item');
    if (openItem?.type === 'item') {
      expect(openItem.icon).toBe('FcOpenedFolder');
    }
  });

  it('should have Exit item with correct icon', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; icon?: string }>;
    };
    const exitItem = menu.items.find(i => i.label === 'actions.exit');

    if (exitItem?.type === 'item') {
      expect(exitItem.icon).toBe('FcLeft');
    }
  });

  it('should call setPickerOpen when Open is clicked', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const openItem = menu.items.find(i => i.label === 'actions.open');

    openItem?.onClick?.();
    expect(mockSetPickerOpen).toHaveBeenCalled();
  });

  it('should call onExit when Exit is clicked', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const exitItem = menu.items.find(i => i.label === 'actions.exit');

    exitItem?.onClick?.();
    expect(mockOnExit).toHaveBeenCalled();
  });

  it('should have divider between Open and Exit', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: { setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string }>;
    };
    const dividerIndex = menu.items.findIndex(item => item.type === 'divider');
    expect(dividerIndex).toBe(1);
  });

  it('should handle missing setPickerOpen gracefully', () => {
    const { result } = renderHook(() =>
      usePdfMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const openItem = menu.items.find(i => i.label === 'actions.open');

    expect(() => openItem?.onClick?.()).not.toThrow();
  });
});
