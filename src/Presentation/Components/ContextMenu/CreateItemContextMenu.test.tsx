// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';

vi.mock('@presentation/Components/ContextMenu/ContextMenuAnchor', () => ({
  default: () => <div />,
}));

vi.mock('@shared/Constants/Animations', () => ({
  randomWindowPosition: () => ({ x: 100, y: 100 }),
}));

vi.mock('@mantine/core', async () => {
  const actual = await vi.importActual('@mantine/core');
  return {
    ...actual,
    Modal: ({
      opened,
      title,
      children,
    }: {
      opened: boolean;
      title?: ReactNode;
      children: ReactNode;
    }) =>
      opened ? (
        <div role="dialog" aria-labelledby={title ? 'modal-title' : undefined}>
          {title && <div id="modal-title">{title}</div>}
          {children}
        </div>
      ) : null,
  };
});

const mockFsNodes = [
  {
    id: 'node-1',
    name: 'notes.txt',
    type: 'file' as const,
    parentId: 'folder-desktop',
    content: '',
    mimeType: 'text/plain',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

import type { FSNode } from '@/Shared/Types/FileSystemTypes';

const mockFileSystem = {
  deleteAsync: vi.fn().mockResolvedValue(undefined),
  createFileAsync: vi.fn().mockResolvedValue({ id: 'new-file-id' }),
  createFolderAsync: vi.fn().mockResolvedValue({ id: 'new-folder-id' }),
  moveAsync: vi.fn().mockResolvedValue(undefined),
  getAllNodes: vi.fn().mockReturnValue([]),
  delete: vi.fn(),
  createFile: vi.fn(),
  createFolder: vi.fn(),
  move: vi.fn(),
};

const mockStore: {
  contextMenu: { x: number; y: number; owner: string | null; targetNodeId?: string };
  closeContextMenu: ReturnType<typeof vi.fn>;
  openWindow: ReturnType<typeof vi.fn>;
  createFile: ReturnType<typeof vi.fn>;
  createFolder: ReturnType<typeof vi.fn>;
  deleteNode: ReturnType<typeof vi.fn>;
  moveNode: ReturnType<typeof vi.fn>;
  copyToClipboard: ReturnType<typeof vi.fn>;
  cutToClipboard: ReturnType<typeof vi.fn>;
  clearClipboard: ReturnType<typeof vi.fn>;
  clipboard: { content: FSNode[]; action: 'copy' | 'cut' | null };
  fsNodes: FSNode[];
  desktopSortMode: string;
  filesSortMode: string;
  setDesktopSortMode: ReturnType<typeof vi.fn>;
  setFilesSortMode: ReturnType<typeof vi.fn>;
  addNotification: ReturnType<typeof vi.fn>;
  setFsNodes: ReturnType<typeof vi.fn>;
  syncIcons: ReturnType<typeof vi.fn>;
} = {
  contextMenu: {
    x: 100,
    y: 200,
    owner: null,
    targetNodeId: undefined,
  },
  closeContextMenu: vi.fn(),
  openWindow: vi.fn(),
  createFile: vi.fn(),
  createFolder: vi.fn(),
  deleteNode: vi.fn(),
  moveNode: vi.fn(),
  copyToClipboard: vi.fn(),
  cutToClipboard: vi.fn(),
  clearClipboard: vi.fn(),
  clipboard: { content: [], action: null },
  fsNodes: mockFsNodes,
  desktopSortMode: 'default',
  filesSortMode: 'default',
  setDesktopSortMode: vi.fn(),
  setFilesSortMode: vi.fn(),
  addNotification: vi.fn(),
  setFsNodes: vi.fn(),
  syncIcons: vi.fn(),
};

vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockStore) => unknown) => selector(mockStore),
  fileSystem: mockFileSystem,
}));

const { default: CreateItemContextMenu } = await import('./CreateItemContextMenu');

describe('CreateItemContextMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStore.contextMenu = { x: 100, y: 200, owner: null, targetNodeId: undefined };
    mockStore.fsNodes = [...mockFsNodes];
    mockStore.desktopSortMode = 'default';
    mockStore.filesSortMode = 'default';
    mockStore.clipboard = { content: [], action: null };
    mockFileSystem.deleteAsync.mockClear();
    mockFileSystem.createFileAsync.mockClear();
    mockFileSystem.createFolderAsync.mockClear();
    mockFileSystem.moveAsync.mockClear();
    mockFileSystem.getAllNodes.mockClear();
  });

  // ── Creation menu (no targetNodeId) ────────────────────────────────────────
  describe('creation mode (no target node)', () => {
    it('should show Create folder and Create new file when opened without target', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.getByText('contextMenu:actions.createFolder')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:actions.createFile')).toBeInTheDocument();
    });

    it('should not show node actions when opened without target', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.queryByText('contextMenu:actions.cut')).not.toBeInTheDocument();
      expect(screen.queryByText('contextMenu:actions.delete')).not.toBeInTheDocument();
    });

    it('should open window when "Create folder" is clicked', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.createFolder'));

      // Assert
      expect(mockStore.openWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'createItem',
          title: 'contextMenu:createItem.folderTitle',
        }),
      );
    });

    it('should not render when owner does not match', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'files', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.queryByText('contextMenu:actions.createFolder')).not.toBeInTheDocument();
    });
  });

  // ── Node actions menu (with targetNodeId) ──────────────────────────────────
  describe('node mode (with target node)', () => {
    it('should show node name as label and Cut/Copy/Delete when target is set', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.getByText('notes.txt')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:actions.cut')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:actions.copy')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:actions.delete')).toBeInTheDocument();
    });

    it('should not show Create folder/file when target is set', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.queryByText('contextMenu:actions.createFolder')).not.toBeInTheDocument();
      expect(screen.queryByText('contextMenu:actions.createFile')).not.toBeInTheDocument();
    });

    it('should open delete confirmation modal when Delete is clicked', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.delete'));

      // Assert — modal opens, deleteNode NOT called yet
      expect(screen.getByText('contextMenu:deleteConfirm.title')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:deleteConfirm.message')).toBeInTheDocument();
      expect(mockStore.deleteNode).not.toHaveBeenCalled();
    });

    it('should call deleteNode when confirming delete', async () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };
      mockFileSystem.deleteAsync.mockResolvedValue(undefined);
      mockFileSystem.getAllNodes.mockReturnValue([]);

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act — open modal then confirm
      fireEvent.click(screen.getByText('contextMenu:actions.delete'));
      fireEvent.click(screen.getByText('common:actions.delete'));

      // Assert
      await vi.waitFor(() => {
        expect(mockFileSystem.deleteAsync).toHaveBeenCalledWith('node-1');
      });
    });

    it('should not call deleteNode when canceling delete', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act — open modal then cancel
      fireEvent.click(screen.getByText('contextMenu:actions.delete'));
      fireEvent.click(screen.getByText('common:actions.cancel'));

      // Assert
      expect(mockStore.deleteNode).not.toHaveBeenCalled();
    });

    it('should call cutToClipboard when Cut is clicked', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.cut'));

      // Assert
      expect(mockStore.cutToClipboard).toHaveBeenCalled();
    });

    it('should call copyToClipboard when Copy is clicked', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.copy'));

      // Assert
      expect(mockStore.copyToClipboard).toHaveBeenCalled();
    });
  });

  // ── Clipboard paste ─────────────────────────────────────────────────────────
  describe('clipboard paste', () => {
    it('should show Paste option when clipboard has content', () => {
      // Arrange
      const copiedNode: FSNode = {
        id: 'copied-node',
        name: 'test.txt',
        type: 'file',
        parentId: 'old',
        content: '',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [copiedNode], action: 'copy' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.getByText('contextMenu:actions.paste')).toBeInTheDocument();
    });

    it('should not show Paste option when clipboard is empty', () => {
      // Arrange
      mockStore.clipboard = { content: [], action: null };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.queryByText('contextMenu:actions.paste')).not.toBeInTheDocument();
    });

    it('should create copy of file when pasting from copy action', async () => {
      // Arrange
      const copiedFile: FSNode = {
        id: 'copied-node',
        name: 'original.txt',
        type: 'file',
        parentId: 'old',
        content: 'file content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [copiedFile], action: 'copy' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      mockFileSystem.createFileAsync.mockResolvedValue({ id: 'new-file-id' });
      mockFileSystem.getAllNodes.mockReturnValue([]);

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.paste'));

      // Assert
      await vi.waitFor(() => {
        expect(mockFileSystem.createFileAsync).toHaveBeenCalledWith(
          expect.stringContaining('original.txt'),
          'file content',
          'folder-desktop',
        );
      });
    });

    it('should move file when pasting from cut action', async () => {
      // Arrange
      const cutFile: FSNode = {
        id: 'cut-node',
        name: 'moved.txt',
        type: 'file',
        parentId: 'old-folder',
        content: '',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [cutFile], action: 'cut' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      mockFileSystem.moveAsync.mockResolvedValue(undefined);
      mockFileSystem.getAllNodes.mockReturnValue([]);

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.paste'));

      // Assert
      await vi.waitFor(() => {
        expect(mockFileSystem.moveAsync).toHaveBeenCalledWith('cut-node', 'folder-desktop');
        expect(mockStore.clearClipboard).toHaveBeenCalled();
      });
    });

    it('should show replace modal when pasting a file that already exists', () => {
      // Arrange - existing file with same name in target folder
      const existingFile: FSNode = {
        id: 'existing-file',
        name: 'test.txt',
        type: 'file',
        parentId: 'folder-desktop',
        content: 'old content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.fsNodes = [
        existingFile,
        {
          id: 'folder-desktop',
          name: 'Desktop',
          type: 'folder',
          parentId: null,
          children: ['existing-file'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const copiedFile: FSNode = {
        id: 'copied-node',
        name: 'test.txt',
        type: 'file',
        parentId: 'other-folder',
        content: 'new content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [copiedFile], action: 'copy' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:actions.paste'));

      // Assert
      expect(screen.getByText('common:messages.replaceFile')).toBeInTheDocument();
      expect(screen.getByText('common:messages.replaceFileMessage')).toBeInTheDocument();
    });

    it('should replace existing file when clicking Yes, replace', async () => {
      // Arrange
      const existingFile: FSNode = {
        id: 'existing-file',
        name: 'test.txt',
        type: 'file',
        parentId: 'folder-desktop',
        content: 'old content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.fsNodes = [
        existingFile,
        {
          id: 'folder-desktop',
          name: 'Desktop',
          type: 'folder',
          parentId: null,
          children: ['existing-file'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const copiedFile: FSNode = {
        id: 'copied-node',
        name: 'test.txt',
        type: 'file',
        parentId: 'other-folder',
        content: 'new content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [copiedFile], action: 'copy' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      mockFileSystem.deleteAsync.mockResolvedValue(undefined);
      mockFileSystem.createFileAsync.mockResolvedValue({ id: 'new-file-id' });
      mockFileSystem.getAllNodes.mockReturnValue([]);

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act - click Paste to open modal
      fireEvent.click(screen.getByText('contextMenu:actions.paste'));
      // Click Yes, replace
      fireEvent.click(screen.getByText('common:messages.yesReplace'));

      // Assert
      await vi.waitFor(() => {
        expect(mockFileSystem.deleteAsync).toHaveBeenCalledWith('existing-file');
        expect(mockFileSystem.createFileAsync).toHaveBeenCalledWith(
          'test.txt',
          'new content',
          'folder-desktop',
        );
      });
    });

    it('should not replace existing file when clicking No', () => {
      // Arrange
      const existingFile: FSNode = {
        id: 'existing-file',
        name: 'test.txt',
        type: 'file',
        parentId: 'folder-desktop',
        content: 'old content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.fsNodes = [
        existingFile,
        {
          id: 'folder-desktop',
          name: 'Desktop',
          type: 'folder',
          parentId: null,
          children: ['existing-file'],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const copiedFile: FSNode = {
        id: 'copied-node',
        name: 'test.txt',
        type: 'file',
        parentId: 'other-folder',
        content: 'new content',
        mimeType: 'text/plain',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockStore.clipboard = { content: [copiedFile], action: 'copy' };
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act - click Paste to open modal
      fireEvent.click(screen.getByText('contextMenu:actions.paste'));
      // Click No
      fireEvent.click(screen.getByText('common:buttons.no'));

      // Assert - should not delete or create
      expect(mockFileSystem.deleteAsync).not.toHaveBeenCalled();
      expect(mockFileSystem.createFileAsync).not.toHaveBeenCalled();
    });
  });

  // ── Sort Icons ─────────────────────────────────────────────────────────────
  describe('sort icons', () => {
    it('should show sort options when context menu opens on desktop without target', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.getByText('contextMenu:sort.title')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:sort.default')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:sort.nameAsc')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:sort.nameDesc')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:sort.byType')).toBeInTheDocument();
    });

    it('should show sort options when context menu opens on files app without target', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'files', targetNodeId: undefined };

      // Act
      render(
        <CreateItemContextMenu
          owner="files"
          parentId="folder-documents"
          currentPath="/home/Documents"
        />,
        { wrapper },
      );

      // Assert
      expect(screen.getByText('contextMenu:sort.title')).toBeInTheDocument();
    });

    it('should NOT show sort options when context menu opens on a file/folder', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: 'node-1' };

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert
      expect(screen.queryByText('contextMenu:sort.title')).not.toBeInTheDocument();
    });

    it('should call setDesktopSortMode when clicking sort option on desktop', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:sort.nameAsc'));

      // Assert
      expect(mockStore.setDesktopSortMode).toHaveBeenCalledWith('name-asc');
      expect(mockStore.closeContextMenu).toHaveBeenCalled();
    });

    it('should call setFilesSortMode when clicking sort option on files app', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'files', targetNodeId: undefined };
      render(
        <CreateItemContextMenu
          owner="files"
          parentId="folder-documents"
          currentPath="/home/Documents"
        />,
        { wrapper },
      );

      // Act
      fireEvent.click(screen.getByText('contextMenu:sort.nameDesc'));

      // Assert
      expect(mockStore.setFilesSortMode).toHaveBeenCalledWith('name-desc');
      expect(mockStore.closeContextMenu).toHaveBeenCalled();
    });

    it('should highlight current sort mode on desktop', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'desktop', targetNodeId: undefined };
      mockStore.desktopSortMode = 'name-asc';

      // Act
      render(
        <CreateItemContextMenu owner="desktop" parentId="folder-desktop" currentPath="/home" />,
        { wrapper },
      );

      // Assert - the active sort option should have fontWeight: 600
      const activeSortOption = screen.getByText('contextMenu:sort.nameAsc').closest('button');
      expect(activeSortOption).toHaveStyle({ fontWeight: 600 });
    });

    it('should highlight current files sort mode independently from desktop', () => {
      // Arrange
      mockStore.contextMenu = { x: 0, y: 0, owner: 'files', targetNodeId: undefined };
      mockStore.filesSortMode = 'type';
      mockStore.desktopSortMode = 'default';

      // Act
      render(
        <CreateItemContextMenu
          owner="files"
          parentId="folder-documents"
          currentPath="/home/Documents"
        />,
        { wrapper },
      );

      // Assert - files sort mode should be highlighted
      const activeSortOption = screen.getByText('contextMenu:sort.byType').closest('button');
      expect(activeSortOption).toHaveStyle({ fontWeight: 600 });

      const defaultOption = screen.getByText('contextMenu:sort.default').closest('button');
      expect(defaultOption).not.toHaveStyle({ fontWeight: 600 });
    });
  });
});
