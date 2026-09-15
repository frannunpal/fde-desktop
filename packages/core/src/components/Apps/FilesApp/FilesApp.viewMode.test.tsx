// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../test/Utils/renderWithMantine';
import type { FSNode } from '../../../types/FileSystemTypes';

const mockStore = vi.hoisted(() => ({
  fsNodes: [] as FSNode[],
  filesSortMode: 'default',
  filesCurrentFolderId: null as string | null,
  setFilesCurrentFolderId: vi.fn(),
  lastCreatedNodeId: null as string | null,
  setLastCreatedNodeId: vi.fn(),
  createFile: vi.fn(),
  createFolder: vi.fn(),
  openWindow: vi.fn(),
  focusWindow: vi.fn(),
  windows: [] as Array<{ id: string; content: string }>,
  contextMenu: {
    x: 0,
    y: 0,
    owner: null as string | null,
    targetNodeId: undefined as string | undefined,
  },
  openContextMenu: vi.fn(),
  closeContextMenu: vi.fn(),
  notifications: [],
  addNotification: vi.fn(),
  removeNotification: vi.fn(),
  customApps: [] as Array<{ id: string; name: string; icon?: string }>,
}));

vi.mock('../../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockStore) => unknown) => selector(mockStore),
}));

import FilesApp from './FilesApp';

const mockFsNodes: FSNode[] = [
  {
    id: 'folder-desktop',
    name: 'Desktop',
    type: 'folder',
    parentId: null,
    children: ['file-cv', 'file-wallpaper'],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'folder-documents',
    name: 'Documents',
    type: 'folder',
    parentId: null,
    children: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-cv',
    name: 'CV_2026_EN.pdf',
    type: 'file',
    parentId: 'folder-desktop',
    content: '',
    mimeType: 'application/pdf',
    url: 'Desktop/CV_2026_EN.pdf',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-wallpaper',
    name: 'wallpaper.jpg',
    type: 'file',
    parentId: 'folder-desktop',
    content: '',
    mimeType: 'image/jpg',
    url: 'Desktop/wallpaper.jpg',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

describe('FilesApp — list/grid view toggle', () => {
  beforeEach(() => {
    mockStore.fsNodes = mockFsNodes;
    mockStore.filesCurrentFolderId = null;
    vi.clearAllMocks();
  });

  it('offers grid view by default and renders no thumbnails in list mode', () => {
    render(<FilesApp />, { wrapper });

    const toggle = screen.getByTestId('files-view-toggle');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('apps:files.toolbar.gridView')).toBe(toggle);

    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    expect(screen.queryByTestId('files-thumbnail-file-wallpaper')).toBeNull();
    expect(screen.getByLabelText('Open file wallpaper.jpg').querySelector('img')).toBeNull();
  });

  it('switches to grid view and renders image thumbnails', () => {
    render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    fireEvent.click(screen.getByTestId('files-view-toggle'));

    const toggle = screen.getByTestId('files-view-toggle');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('apps:files.toolbar.listView')).toBe(toggle);

    const card = screen.getByLabelText('Open file wallpaper.jpg');
    expect(card.querySelector('[data-testid="files-thumbnail-file-wallpaper"]')).not.toBeNull();
    expect(card.querySelector('img')?.getAttribute('src')).toContain('wallpaper.jpg');
  });

  it('toggles back to list view', () => {
    render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    fireEvent.click(screen.getByTestId('files-view-toggle'));
    fireEvent.click(screen.getByTestId('files-view-toggle'));

    expect(screen.getByTestId('files-view-toggle')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('files-thumbnail-file-wallpaper')).toBeNull();
    expect(screen.getByLabelText('Open file wallpaper.jpg').querySelector('img')).toBeNull();
  });

  it('keeps grid mode while navigating between folders', () => {
    render(<FilesApp />, { wrapper });
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.gridView'));

    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    expect(screen.getByTestId('files-view-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('files-thumbnail-file-wallpaper')).toBeInTheDocument();
  });

  it('keeps double-click open and the context menu working in grid mode', () => {
    render(<FilesApp />, { wrapper });
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.gridView'));
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    fireEvent.doubleClick(screen.getByLabelText('Open file wallpaper.jpg'));
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'image-viewer',
        contentData: { src: 'Desktop/wallpaper.jpg' },
      }),
    );

    fireEvent.contextMenu(screen.getByLabelText('Open file wallpaper.jpg'));
    expect(mockStore.openContextMenu).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      'files',
      'file-wallpaper',
    );
  });
});
