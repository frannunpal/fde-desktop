// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import type { ReactNode } from 'react';
import type { DesktopIconEntity } from '@/Shared/Interfaces/IDesktopIcon';

vi.mock('@presentation/Hooks/useAppName', () => ({
  useAppName: (appId: string | undefined) => {
    if (!appId) return '';
    const names: Record<string, string> = {
      notepad: 'Notepad',
      settings: 'Settings',
      files: 'Files',
    };
    return names[appId] ?? appId;
  },
}));

const { default: DesktopIcon } = await import('./DesktopIcon');

const wrapper = ({ children }: { children: ReactNode }) => (
  <MantineProvider>{children}</MantineProvider>
);

const makeIcon = (overrides: Partial<DesktopIconEntity> = {}): DesktopIconEntity => ({
  id: 'icon-1',
  name: 'Notepad',
  icon: '📝',
  x: 20,
  y: 20,
  appId: 'notepad',
  ...overrides,
});

const noop = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
});

describe('DesktopIcon component', () => {
  it('should render the translated app name', () => {
    render(<DesktopIcon icon={makeIcon()} onDoubleClick={noop} onContextMenu={noop} />, {
      wrapper,
    });

    expect(screen.getByText('Notepad')).toBeInTheDocument();
  });

  it('should render the icon image', () => {
    render(<DesktopIcon icon={makeIcon()} onDoubleClick={noop} onContextMenu={noop} />, {
      wrapper,
    });

    expect(screen.getByText('📝')).toBeInTheDocument();
  });

  it('should call onDoubleClick with appId when double-clicked', () => {
    const handleDoubleClick = vi.fn();

    render(
      <DesktopIcon icon={makeIcon()} onDoubleClick={handleDoubleClick} onContextMenu={noop} />,
      { wrapper },
    );
    fireEvent.dblClick(screen.getByRole('button', { name: 'Notepad' }));

    expect(handleDoubleClick).toHaveBeenCalledWith('notepad', undefined);
  });

  it('should call onDoubleClick with appId and nodeId when icon has nodeId', () => {
    const handleDoubleClick = vi.fn();

    render(
      <DesktopIcon
        icon={makeIcon({ nodeId: 'folder-123' })}
        onDoubleClick={handleDoubleClick}
        onContextMenu={noop}
      />,
      { wrapper },
    );
    fireEvent.dblClick(screen.getByRole('button', { name: 'Notepad' }));

    expect(handleDoubleClick).toHaveBeenCalledWith('notepad', 'folder-123');
  });

  it('should call onDoubleClick when Enter key is pressed', () => {
    const handleDoubleClick = vi.fn();

    render(
      <DesktopIcon icon={makeIcon()} onDoubleClick={handleDoubleClick} onContextMenu={noop} />,
      { wrapper },
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Notepad' }), { key: 'Enter' });

    expect(handleDoubleClick).toHaveBeenCalledWith('notepad', undefined);
  });

  it('should position itself at the given x/y coordinates', () => {
    const { container } = render(
      <DesktopIcon icon={makeIcon({ x: 50, y: 100 })} onDoubleClick={noop} onContextMenu={noop} />,
      { wrapper },
    );
    const root = container.querySelector('[role="button"]') as HTMLElement;

    expect(root.style.left).toBe('50px');
    expect(root.style.top).toBe('100px');
  });

  it('should call onContextMenu with nodeId on right-click when icon has nodeId', () => {
    const handleContextMenu = vi.fn();

    render(
      <DesktopIcon
        icon={makeIcon({ nodeId: 'node-abc' })}
        onDoubleClick={noop}
        onContextMenu={handleContextMenu}
      />,
      { wrapper },
    );
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Notepad' }));

    expect(handleContextMenu).toHaveBeenCalledWith(expect.any(Object), 'node-abc');
  });

  it('should not trigger onContextMenu on right-click when icon has no nodeId and app has no hasContextMenu', () => {
    const handleContextMenu = vi.fn();

    render(
      <DesktopIcon icon={makeIcon()} onDoubleClick={noop} onContextMenu={handleContextMenu} />,
      { wrapper },
    );
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Notepad' }));

    expect(handleContextMenu).not.toHaveBeenCalled();
  });

  it('should call onContextMenu on right-click when icon has nodeId', () => {
    const handleContextMenu = vi.fn();

    render(
      <DesktopIcon
        icon={makeIcon({ nodeId: 'node-abc' })}
        onDoubleClick={noop}
        onContextMenu={handleContextMenu}
      />,
      { wrapper },
    );
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Notepad' }));

    expect(handleContextMenu).toHaveBeenCalledWith(expect.any(Object), 'node-abc');
  });

  it('should show file name for file icons (not appId)', () => {
    render(
      <DesktopIcon
        icon={makeIcon({ appId: undefined, name: 'document.pdf', nodeId: 'file-1' })}
        onDoubleClick={noop}
        onContextMenu={noop}
      />,
      { wrapper },
    );

    expect(screen.getByText('document.pdf')).toBeInTheDocument();
  });

  it('should show app name for app shortcuts (files use icon.name)', () => {
    render(<DesktopIcon icon={makeIcon()} onDoubleClick={noop} onContextMenu={noop} />, {
      wrapper,
    });

    expect(screen.getByText('Notepad')).toBeInTheDocument();
  });

  it('should use original name for files (not translated)', () => {
    render(
      <DesktopIcon
        icon={makeIcon({ appId: 'notepad', name: 'MyNotes.txt', nodeId: 'file-1' })}
        onDoubleClick={noop}
        onContextMenu={noop}
      />,
      { wrapper },
    );

    expect(screen.getByText('MyNotes.txt')).toBeInTheDocument();
  });
});
