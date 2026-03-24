// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTerminalMenuBarElements } from './useTerminalMenuBar';

const mockStoreState: Record<string, { scrollback: number; shell: string }> = {};
const mockStoreActions = {
  setScrollback: vi.fn((id: string, scrollback: number) => {
    mockStoreState[id] = {
      ...(mockStoreState[id] ?? { scrollback: 5000, shell: '/bin/zsh' }),
      scrollback,
    };
  }),
  setShell: vi.fn((id: string, shell: string) => {
    mockStoreState[id] = {
      ...(mockStoreState[id] ?? { scrollback: 5000, shell: '/bin/zsh' }),
      shell,
    };
  }),
};

vi.mock('./terminalStore', () => ({
  useScrollback: (id: string) => mockStoreState[id]?.scrollback ?? 5000,
  useShell: (id: string) => mockStoreState[id]?.shell ?? '/bin/zsh',
  useTerminalStore: (selector: (s: typeof mockStoreActions) => unknown) =>
    selector(mockStoreActions),
}));

vi.mock('react-i18next', () => ({
  useTranslation: (ns?: string) => ({
    t: (key: string) => (ns ? `${ns}:${key}` : key),
  }),
}));

describe('useTerminalMenuBarElements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(mockStoreState).forEach(key => delete mockStoreState[key]);
  });

  it('should return three elements (menu, number-input, select)', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    expect(result.current).toHaveLength(3);
    expect(result.current[0].type).toBe('menu');
    expect(result.current[1].type).toBe('number-input');
    expect(result.current[2].type).toBe('select');
  });

  it('should include Edit menu with copy, paste, clear, reset items', () => {
    const onExit = vi.fn();

    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit,
      }),
    );

    const editMenu = result.current[0] as {
      type: string;
      label: string;
      items: Array<{ type: string; onClick?: () => void }>;
    };
    expect(editMenu.type).toBe('menu');
    expect(editMenu.label).toBe('common:menu.edit');

    const items = editMenu.items.filter(i => i.type === 'item');
    expect(items.length).toBeGreaterThanOrEqual(4);
  });

  it('should disable actions when not connected', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
        connectionStatus: 'disconnected',
      }),
    );

    const editMenu = result.current[0] as {
      type: string;
      items: Array<{ type: string; disabled?: boolean }>;
    };
    const items = editMenu.items.filter(i => i.type === 'item');
    expect(items[0]).toHaveProperty('disabled', true);
  });

  it('should enable actions when connected', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
        connectionStatus: 'connected',
      }),
    );

    const editMenu = result.current[0] as {
      type: string;
      items: Array<{ type: string; disabled?: boolean }>;
    };
    const items = editMenu.items.filter(i => i.type === 'item');
    expect(items[0]).toHaveProperty('disabled', false);
  });

  it('should include reconnect button when not connected and reconnect callback provided', () => {
    const reconnect = vi.fn();

    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
        reconnect,
        connectionStatus: 'disconnected',
      }),
    );

    const editMenu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label?: string; onClick?: () => void }>;
    };
    const items = editMenu.items.filter(i => i.type === 'item');
    const reconnectItem = items.find(i => i.label === 'apps:terminal.menu.reconnect');
    expect(reconnectItem).toBeDefined();
  });

  it('should not include reconnect button when connected', () => {
    const reconnect = vi.fn();

    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
        reconnect,
        connectionStatus: 'connected',
      }),
    );

    const editMenu = result.current[0] as {
      type: string;
      items: Array<{ type: string; label?: string }>;
    };
    const items = editMenu.items.filter(i => i.type === 'item');
    const reconnectItem = items.find(i => i.label === 'apps:terminal.menu.reconnect');
    expect(reconnectItem).toBeUndefined();
  });

  it('should include number-input with scrollback value', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const numberInput = result.current[1] as {
      type: string;
      min: number;
      max: number;
      value: number;
      step: number;
      placeholder: string;
    };
    expect(numberInput.type).toBe('number-input');
    expect(numberInput.min).toBe(100);
    expect(numberInput.max).toBe(50000);
    expect(numberInput.step).toBe(100);
    expect(numberInput.value).toBe(5000);
    expect(numberInput.placeholder).toBe('5000');
  });

  it('should call setScrollback when number-input onChange is triggered', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const numberInput = result.current[1] as { onChange: (v: number) => void };
    numberInput.onChange(3000);

    expect(mockStoreActions.setScrollback).toHaveBeenCalledWith('window-1', 3000);
  });

  it('should include select with shell options', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const select = result.current[2] as {
      type: string;
      options: { value: string; label: string }[];
      value: string;
    };
    expect(select.type).toBe('select');
    expect(select.options).toHaveLength(2);
    expect(select.options[0]).toEqual({ value: '/bin/sh', label: 'sh' });
    expect(select.options[1]).toEqual({ value: '/bin/zsh', label: 'zsh' });
    expect(select.value).toBe('/bin/zsh');
  });

  it('should call setShell when select onChange is triggered', () => {
    const { result } = renderHook(() =>
      useTerminalMenuBarElements({
        windowId: 'window-1',
        onExit: vi.fn(),
      }),
    );

    const select = result.current[2] as { onChange: (v: string) => void };
    select.onChange('/bin/sh');

    expect(mockStoreActions.setShell).toHaveBeenCalledWith('window-1', '/bin/sh');
  });
});
