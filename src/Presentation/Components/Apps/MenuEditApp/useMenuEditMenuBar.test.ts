import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useMenuEditMenuBarElements } from './useMenuEditMenuBar';

const mockStoreState: Record<string, { isDirty: boolean }> = {};

vi.mock('./menuEditStore', () => ({
  useIsDirty: (windowId: string) => mockStoreState[windowId]?.isDirty ?? false,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('useMenuEditMenuBarElements', () => {
  const mockCreateFolder = vi.fn();
  const mockSave = vi.fn();
  const mockDiscard = vi.fn();
  const mockOnExit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStoreState).forEach(key => delete mockStoreState[key]);
  });

  it('should return a menu with File items', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: { createFolder: mockCreateFolder, save: mockSave, discard: mockDiscard },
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
    expect(menu.items).toHaveLength(6);
  });

  it('should have New Folder item with FcPlus icon', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; icon?: string }>;
    };
    const newFolderItem = menu.items.find(i => i.label === 'newFolder');

    expect(newFolderItem?.type).toBe('item');
    if (newFolderItem?.type === 'item') {
      expect(newFolderItem.icon).toBe('FcPlus');
    }
  });

  it('should have Save item enabled when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; disabled?: boolean }>;
    };
    const saveItem = menu.items.find(i => i.label === 'actions.save');

    expect(saveItem?.disabled).toBe(false);
  });

  it('should have Save item disabled when isDirty is false', () => {
    mockStoreState['window-1'] = { isDirty: false };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; disabled?: boolean }>;
    };
    const saveItem = menu.items.find(i => i.label === 'actions.save');

    expect(saveItem?.disabled).toBe(true);
  });

  it('should have Discard item enabled when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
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

  it('should have Discard item disabled when isDirty is false', () => {
    mockStoreState['window-1'] = { isDirty: false };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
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

  it('should have Exit item', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; icon?: string }>;
    };
    const exitItem = menu.items.find(i => i.label === 'actions.exit');

    expect(exitItem?.type).toBe('item');
    if (exitItem?.type === 'item') {
      expect(exitItem.icon).toBe('FcLeft');
    }
  });

  it('should call createFolder when New Folder is clicked', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: { createFolder: mockCreateFolder },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const newFolderItem = menu.items.find(i => i.label === 'newFolder');

    newFolderItem?.onClick?.();
    expect(mockCreateFolder).toHaveBeenCalled();
  });

  it('should call save when Save is clicked', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: { save: mockSave },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const saveItem = menu.items.find(i => i.label === 'actions.save');

    saveItem?.onClick?.();
    expect(mockSave).toHaveBeenCalled();
  });

  it('should call discard when Discard is clicked', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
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
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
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

  it('should include dirty-indicator when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(2);
    expect(result.current[0].type).toBe('menu');
    expect(result.current[1].type).toBe('dirty-indicator');
  });

  it('should not include dirty-indicator when isDirty is false', () => {
    mockStoreState['window-1'] = { isDirty: false };

    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].type).toBe('menu');
  });

  it('should have two dividers in menu', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: {},
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string }>;
    };
    const dividers = menu.items.filter(i => i.type === 'divider');
    expect(dividers).toHaveLength(2);
  });

  it('should handle missing contentData gracefully', () => {
    const { result } = renderHook(() =>
      useMenuEditMenuBarElements({
        windowId: 'window-1',
        contentData: undefined,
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
