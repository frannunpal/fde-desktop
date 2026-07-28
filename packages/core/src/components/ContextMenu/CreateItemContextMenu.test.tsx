// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MantineProvider, createTheme } from '@mantine/core';
import 'fake-indexeddb/auto';

const theme = createTheme({});

// --- Mocks ---

const mockOpenApp = vi.fn();
const mockCloseContextMenu = vi.fn();
const mockFsNodes: any[] = [];

vi.mock('../../hooks/useOpenApp', () => ({
  useOpenApp: () => mockOpenApp,
}));

vi.mock('../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (s: any) => unknown) =>
    selector({
      contextMenu: { owner: 'desktop', x: 100, y: 200, targetNodeId: null },
      closeContextMenu: mockCloseContextMenu,
      copyToClipboard: vi.fn(),
      cutToClipboard: vi.fn(),
      clipboard: { content: [], action: 'copy' as const },
      clearClipboard: vi.fn(),
      fsNodes: mockFsNodes,
      addNotification: vi.fn(),
      openWindow: vi.fn(),
      desktopSortMode: 'default' as const,
      filesSortMode: 'default' as const,
      setDesktopSortMode: vi.fn(),
      setFilesSortMode: vi.fn(),
      setFsNodes: vi.fn(),
      syncIcons: vi.fn(),
    }),
  fileSystem: {
    delete: vi.fn(),
    createFolder: vi.fn(),
    createFile: vi.fn(),
    move: vi.fn(),
    getChildren: vi.fn(() => []),
    getAllNodes: vi.fn(() => []),
  },
}));

import CreateItemContextMenu from './CreateItemContextMenu';

function Wrapper({ children }: { children: React.ReactNode }) {
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}

describe('CreateItemContextMenu — Settings → Wallpaper', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Settings > Wallpaper option when owner is desktop', () => {
    render(
      <Wrapper>
        <CreateItemContextMenu owner="desktop" parentId="root" currentPath="/home" />
      </Wrapper>,
    );

    expect(screen.getByText('Wallpaper')).toBeInTheDocument();
  });

  it('does NOT render Settings > Wallpaper when owner is files', () => {
    render(
      <Wrapper>
        <CreateItemContextMenu owner="files" parentId="root" currentPath="/home" />
      </Wrapper>,
    );

    expect(screen.queryByText('Wallpaper')).not.toBeInTheDocument();
  });

  it('opens settings with initialSection=wallpaper when clicked', () => {
    render(
      <Wrapper>
        <CreateItemContextMenu owner="desktop" parentId="root" currentPath="/home" />
      </Wrapper>,
    );

    fireEvent.click(screen.getByText('Wallpaper'));

    expect(mockCloseContextMenu).toHaveBeenCalled();
    expect(mockOpenApp).toHaveBeenCalledWith('settings', {
      contentData: { initialSection: 'wallpaper' },
    });
  });
});
