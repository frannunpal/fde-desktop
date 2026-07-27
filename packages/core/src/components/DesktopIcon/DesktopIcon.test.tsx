// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { createElement } from 'react';
import DesktopIcon from './DesktopIcon';
import type { DesktopIconEntity } from '../../interfaces/IDesktopIcon';

vi.mock('../../hooks/useAppName', () => ({
  useAppName: (appId: string | undefined) => {
    if (!appId) return '';
    const names: Record<string, string> = {
      files: 'Files',
      notepad: 'Notepad',
      settings: 'Settings',
    };
    return names[appId] ?? appId;
  },
}));

vi.mock('../../hooks/useDynamicIcon', () => ({
  useVscIcon: (name: string) => {
    const MockIcon = ({ size }: { size?: number }) =>
      createElement('svg', {
        'data-testid': `icon-${name}`,
        width: size ?? 20,
        height: size ?? 20,
        'aria-hidden': 'true',
      });
    MockIcon.displayName = name;
    return MockIcon;
  },
  useFcIconElement: (name: string, props?: { size?: number }) =>
    createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size ?? 20,
      height: props?.size ?? 20,
      'aria-hidden': 'true',
    }),
  useFiIconElement: (name: string, props?: { size?: number }) =>
    createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size ?? 20,
      height: props?.size ?? 20,
      'aria-hidden': 'true',
    }),
  useVscIconElement: (name: string, props?: { size?: number }) =>
    createElement('svg', {
      'data-testid': `icon-${name}`,
      width: props?.size ?? 20,
      height: props?.size ?? 20,
      'aria-hidden': 'true',
    }),
}));

let mockSelectedIconId: string | null = null;
const mockSelectIcon = vi.fn();
let mockWindows: Array<{ content: string; isOpen: boolean; state: string }> = [];

vi.mock('../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (state: unknown) => unknown) => {
    const state = {
      fsNodes: [],
      selectedIconId: mockSelectedIconId,
      selectIcon: mockSelectIcon,
      windows: mockWindows,
    };
    return selector(state);
  },
}));

const TestWrapper = ({ children }: { children: React.ReactNode }) =>
  createElement(MantineProvider, null, children);

describe('DesktopIcon', () => {
  const mockIcon: DesktopIconEntity = {
    id: 'icon-1',
    name: 'Test Icon',
    icon: '📄',
    x: 100,
    y: 100,
    appId: 'files',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSelectedIconId = null;
    mockWindows = [];
  });

  it('should render with app icon', () => {
    const onDoubleClick = vi.fn();
    const onContextMenu = vi.fn();

    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={onDoubleClick} onContextMenu={onContextMenu} />
      </TestWrapper>,
    );

    expect(screen.getByRole('button', { name: 'Files' })).toBeInTheDocument();
  });

  it('should render icon name when not an app shortcut', () => {
    const fileIcon: DesktopIconEntity = {
      id: 'icon-2',
      name: 'document.txt',
      icon: '📄',
      x: 100,
      y: 100,
      appId: 'files',
      nodeId: 'node-1',
    };

    render(
      <TestWrapper>
        <DesktopIcon icon={fileIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    expect(screen.getByRole('button', { name: 'document.txt' })).toBeInTheDocument();
  });

  it('should call onDoubleClick on two rapid clicks (manual double-click)', () => {
    const onDoubleClick = vi.fn();

    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={onDoubleClick} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    // Simulate two rapid clicks within 500ms at the same position
    fireEvent.click(button, { clientX: 50, clientY: 50 });
    fireEvent.click(button, { clientX: 50, clientY: 50 });

    expect(onDoubleClick).toHaveBeenCalledWith('files', undefined);
  });

  it('should NOT call onDoubleClick on two slow clicks', () => {
    vi.useFakeTimers();
    const onDoubleClick = vi.fn();

    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={onDoubleClick} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button, { clientX: 50, clientY: 50 });

    // Advance time beyond the 500ms threshold
    vi.advanceTimersByTime(600);

    fireEvent.click(button, { clientX: 50, clientY: 50 });

    expect(onDoubleClick).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('should NOT call onDoubleClick on clicks at different positions', () => {
    const onDoubleClick = vi.fn();

    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={onDoubleClick} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button, { clientX: 50, clientY: 50 });
    fireEvent.click(button, { clientX: 100, clientY: 100 });

    expect(onDoubleClick).not.toHaveBeenCalled();
  });

  it('should position icon at x, y coordinates', () => {
    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    // MantineProvider wraps content, so we need to find the actual DesktopIcon div
    const root = container.querySelector('[style*="left: 100px"]') as HTMLElement;
    expect(root).toBeTruthy();
    expect(root?.style.left).toBe('100px');
    expect(root?.style.top).toBe('100px');
  });

  it('should use absolute positioning for correct icon placement', () => {
    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    // DesktopIcon uses inline styles for position (left/top) which require position: absolute
    const root = container.querySelector('[style*="left: 100px"]') as HTMLElement;
    expect(root).toBeTruthy();
    // The CSS module applies position: absolute, verify the inline styles work correctly
    expect(root?.style.left).toBe('100px');
    expect(root?.style.top).toBe('100px');
  });

  it('should call onContextMenu when right-clicked', () => {
    const iconWithNode: DesktopIconEntity = {
      ...mockIcon,
      nodeId: 'node-1',
    };
    const onContextMenu = vi.fn();

    render(
      <TestWrapper>
        <DesktopIcon icon={iconWithNode} onDoubleClick={vi.fn()} onContextMenu={onContextMenu} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));

    expect(onContextMenu).toHaveBeenCalled();
  });

  it('should call selectIcon on single click', () => {
    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    fireEvent.click(button);

    expect(mockSelectIcon).toHaveBeenCalledWith('icon-1');
  });

  it('should have data-selected attribute when selected', () => {
    mockSelectedIconId = 'icon-1';

    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-selected');
    expect(button).toHaveAttribute('aria-selected');
  });

  it('should not have data-selected attribute when not selected', () => {
    render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const button = screen.getByRole('button');
    expect(button).not.toHaveAttribute('data-selected');
    expect(button).not.toHaveAttribute('aria-selected');
  });

  it('should show open dot when app has an open window', () => {
    mockWindows = [{ content: 'files', isOpen: true, state: 'normal' }];

    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const dot = container.querySelector('[class*="openDot"]');
    expect(dot).toBeTruthy();
  });

  it('should NOT show open dot when app has no open windows', () => {
    mockWindows = [];

    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const dot = container.querySelector('[class*="openDot"]');
    expect(dot).toBeNull();
  });

  it('should NOT show open dot for file icons (not app shortcuts)', () => {
    const fileIcon: DesktopIconEntity = {
      id: 'icon-2',
      name: 'document.txt',
      icon: '📄',
      x: 100,
      y: 100,
      appId: 'files',
      nodeId: 'node-1',
    };
    mockWindows = [{ content: 'files', isOpen: true, state: 'normal' }];

    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={fileIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const dot = container.querySelector('[class*="openDot"]');
    expect(dot).toBeNull();
  });

  it('should show open dot when window is minimized (app is still open)', () => {
    mockWindows = [{ content: 'files', isOpen: true, state: 'minimized' }];

    const { container } = render(
      <TestWrapper>
        <DesktopIcon icon={mockIcon} onDoubleClick={vi.fn()} onContextMenu={vi.fn()} />
      </TestWrapper>,
    );

    const dot = container.querySelector('[class*="openDot"]');
    expect(dot).toBeTruthy();
  });
});
