import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSettingsMenuBarElements } from './useSettingsMenuBar';

const mockStoreState: Record<string, { isDirty: boolean }> = {};

vi.mock('./settingsAppStore', () => ({
  useIsDirty: (windowId: string) => mockStoreState[windowId]?.isDirty ?? false,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('useSettingsMenuBarElements', () => {
  const mockDiscard = vi.fn();
  const mockOnExit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStoreState).forEach(key => delete mockStoreState[key]);
  });

  it('should return a menu with File items', () => {
    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: { discard: mockDiscard },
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

  it('should have Discard disabled when isDirty is false', () => {
    mockStoreState['window-2'] = { isDirty: false };

    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-2',
        contentData: { discard: mockDiscard },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; disabled?: boolean }>;
    };
    const discardItem = menu.items.find(i => i.label === 'actions.discard');

    expect(discardItem?.disabled).toBe(true);
  });

  it('should have Discard enabled when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: { discard: mockDiscard },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; disabled?: boolean }>;
    };
    const discardItem = menu.items.find(i => i.label === 'actions.discard');

    expect(discardItem?.disabled).toBe(false);
  });

  it('should include dirty-indicator when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: { discard: mockDiscard },
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(2);
    expect(result.current[0].type).toBe('menu');
    expect(result.current[1].type).toBe('dirty-indicator');
  });

  it('should not include dirty-indicator when isDirty is false', () => {
    mockStoreState['window-2'] = { isDirty: false };

    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-2',
        contentData: { discard: mockDiscard },
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].type).toBe('menu');
  });

  it('should call discard when Discard Changes is clicked', () => {
    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: { discard: mockDiscard },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const discardItem = menu.items.find(i => i.label === 'actions.discard');

    discardItem?.onClick?.();
    expect(mockDiscard).toHaveBeenCalled();
  });

  it('should call onExit when Exit is clicked', () => {
    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: { discard: mockDiscard },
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

  it('should handle missing discard gracefully', () => {
    const { result } = renderHook(() =>
      useSettingsMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };

    expect(() => {
      menu.items.forEach(i => i.onClick?.());
    }).not.toThrow();
  });
});
