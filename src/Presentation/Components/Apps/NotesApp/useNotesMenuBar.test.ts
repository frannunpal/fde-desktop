import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useNotesMenuBarElements } from './useNotesMenuBar';
import type { NotesAppActions } from './NotesApp';

const mockStoreState: Record<string, { isDirty: boolean }> = {};

vi.mock('./notesStore', () => ({
  useIsDirty: (windowId: string) => mockStoreState[windowId]?.isDirty ?? false,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('useNotesMenuBarElements', () => {
  const mockActions: NotesAppActions = {
    new: vi.fn(),
    save: vi.fn(),
    saveAs: vi.fn(),
  };

  const mockSetPickerOpen = vi.fn();
  const mockOnExit = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStoreState).forEach(key => delete mockStoreState[key]);
  });

  it('should return a menu with File items', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions, setPickerOpen: mockSetPickerOpen },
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
    expect(menu.items).toHaveLength(7);
  });

  it('should have Save disabled when isDirty is false', () => {
    mockStoreState['window-2'] = { isDirty: false };

    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-2',
        contentData: { actions: mockActions },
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

  it('should have Save enabled when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions },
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

  it('should include dirty-indicator when isDirty is true', () => {
    mockStoreState['window-1'] = { isDirty: true };

    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions },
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
      useNotesMenuBarElements({
        windowId: 'window-2',
        contentData: { actions: mockActions },
        onExit: mockOnExit,
      }),
    );

    expect(result.current).toHaveLength(1);
    expect(result.current[0].type).toBe('menu');
  });

  it('should call actions.new when New is clicked', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions, setPickerOpen: mockSetPickerOpen },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const newItem = menu.items.find(i => i.label === 'actions.new');

    newItem?.onClick?.();
    expect(mockActions.new).toHaveBeenCalled();
  });

  it('should call setPickerOpen when Open is clicked', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions, setPickerOpen: mockSetPickerOpen },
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

  it('should call actions.save when Save is clicked', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions },
        onExit: mockOnExit,
      }),
    );

    const menu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label: string; onClick?: () => void }>;
    };
    const saveItem = menu.items.find(i => i.label === 'actions.save');

    saveItem?.onClick?.();
    expect(mockActions.save).toHaveBeenCalled();
  });

  it('should call onExit when Exit is clicked', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
        windowId: 'window-1',
        contentData: { actions: mockActions },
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

  it('should handle missing actions gracefully', () => {
    const { result } = renderHook(() =>
      useNotesMenuBarElements({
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
