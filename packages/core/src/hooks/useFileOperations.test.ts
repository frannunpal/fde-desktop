// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { FSNode } from '../types/FileSystemTypes';
import type { FileNode } from '../interfaces/FileNode';
import type { FolderNode } from '../interfaces/FolderNode';

const mockMove = vi.fn();
const mockCreateFile = vi.fn();
const mockCreateFolder = vi.fn();
const mockDelete = vi.fn();
const mockGetChildren = vi.fn();
const mockGetAllNodes = vi.fn();

const mockSetFsNodes = vi.fn();
const mockSyncIcons = vi.fn();
const mockAddNotification = vi.fn();

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({
      get fsNodes() {
        return mockFsNodes;
      },
      setFsNodes: mockSetFsNodes,
      syncIcons: mockSyncIcons,
      addNotification: mockAddNotification,
    }),
  ),
  fileSystem: {
    move: mockMove,
    createFile: mockCreateFile,
    createFolder: mockCreateFolder,
    delete: mockDelete,
    getChildren: mockGetChildren,
    getAllNodes: mockGetAllNodes,
  },
}));

let mockFsNodes: FSNode[] = [];

const makeFileNode = (overrides: Partial<FileNode> = {}): FileNode => ({
  id: 'file-1',
  name: 'photo.jpg',
  type: 'file',
  parentId: 'folder-src',
  mimeType: 'image/jpeg',
  content: '',
  url: undefined,
  createdAt: new Date().toISOString(),
  ...overrides,
});

const makeFolderNode = (overrides: Partial<FolderNode> = {}): FolderNode => ({
  id: 'folder-1',
  name: 'Documents',
  type: 'folder',
  parentId: null,
  iconName: undefined,
  iconColor: undefined,
  createdAt: new Date().toISOString(),
  ...overrides,
});

describe('useFileOperations', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockFsNodes = [];
    mockGetAllNodes.mockReturnValue([]);
    mockCreateFile.mockResolvedValue({ id: 'new-file', name: 'photo.jpg' });
    mockCreateFolder.mockResolvedValue({ id: 'new-folder', name: 'Documents' });
    mockMove.mockResolvedValue(undefined);
    mockDelete.mockResolvedValue(undefined);
    mockGetChildren.mockReturnValue([]);
  });

  // Lazy import to pick up the vi.mock
  const getHook = async () => {
    const { useFileOperations } = await import('./useFileOperations');
    return useFileOperations;
  };

  describe('findExistingNode', () => {
    it('returns the node matching name and parentId', async () => {
      // Arrange
      const target = makeFileNode({ id: 'existing-1', name: 'photo.jpg', parentId: 'folder-dst' });
      mockFsNodes = [target];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      const found = result.current.findExistingNode('photo.jpg', 'folder-dst');

      // Assert
      expect(found).toBe(target);
    });

    it('returns undefined when no node matches', async () => {
      // Arrange
      mockFsNodes = [makeFileNode({ name: 'other.jpg', parentId: 'folder-dst' })];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      const found = result.current.findExistingNode('photo.jpg', 'folder-dst');

      // Assert
      expect(found).toBeUndefined();
    });
  });

  describe('moveNode', () => {
    it('calls fileSystem.move with correct nodeId and targetFolderId when no conflict', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.moveNode('file-1', 'folder-dst');
      });

      // Assert
      expect(mockMove).toHaveBeenCalledWith('file-1', 'folder-dst');
    });

    it('calls setFsNodes and syncIcons after successful move', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      const updatedNodes = [makeFileNode({ parentId: 'folder-dst' })];
      mockGetAllNodes.mockReturnValue(updatedNodes);
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.moveNode('file-1', 'folder-dst');
      });

      // Assert
      expect(mockSetFsNodes).toHaveBeenCalledWith(updatedNodes);
      expect(mockSyncIcons).toHaveBeenCalled();
    });

    it('returns true on successful move', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = false;
      await act(async () => {
        success = await result.current.moveNode('file-1', 'folder-dst');
      });

      // Assert
      expect(success).toBe(true);
    });

    it('sets replaceConfirm.opened=true and returns false when same-name node exists at target', async () => {
      // Arrange
      const node = makeFileNode({ id: 'file-1', name: 'photo.jpg', parentId: 'folder-src' });
      const conflict = makeFileNode({
        id: 'file-existing',
        name: 'photo.jpg',
        parentId: 'folder-dst',
      });
      mockFsNodes = [node, conflict];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = true;
      await act(async () => {
        success = await result.current.moveNode('file-1', 'folder-dst');
      });

      // Assert
      expect(success).toBe(false);
      expect(result.current.replaceConfirm.opened).toBe(true);
      expect(mockMove).not.toHaveBeenCalled();
    });

    it('calls addNotification and returns false when fileSystem.move throws', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      mockMove.mockRejectedValueOnce(new Error('Permission denied'));
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = true;
      await act(async () => {
        success = await result.current.moveNode('file-1', 'folder-dst');
      });

      // Assert
      expect(success).toBe(false);
      expect(mockAddNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Move Failed', message: 'Permission denied' }),
      );
    });

    it('returns false when nodeId is not found in fsNodes', async () => {
      // Arrange
      mockFsNodes = [];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = true;
      await act(async () => {
        success = await result.current.moveNode('nonexistent-id', 'folder-dst');
      });

      // Assert
      expect(success).toBe(false);
      expect(mockMove).not.toHaveBeenCalled();
    });
  });

  describe('copyNode', () => {
    it('calls fileSystem.createFile for file nodes with correct args', async () => {
      // Arrange
      const node = makeFileNode({ content: 'file content' });
      mockFsNodes = [node];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('file-1', 'folder-dst');
      });

      // Assert
      expect(mockCreateFile).toHaveBeenCalledWith('photo.jpg', 'file content', 'folder-dst');
    });

    it('calls setFsNodes and syncIcons after successful file copy', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('file-1', 'folder-dst');
      });

      // Assert
      expect(mockSetFsNodes).toHaveBeenCalled();
      expect(mockSyncIcons).toHaveBeenCalled();
    });

    it('returns true on successful copy', async () => {
      // Arrange
      const node = makeFileNode();
      mockFsNodes = [node];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = false;
      await act(async () => {
        success = await result.current.copyNode('file-1', 'folder-dst');
      });

      // Assert
      expect(success).toBe(true);
    });

    it('sets replaceConfirm.opened=true when same-name file exists at destination', async () => {
      // Arrange
      const node = makeFileNode({ id: 'file-src', name: 'photo.jpg', parentId: 'folder-src' });
      const conflict = makeFileNode({ id: 'file-dst', name: 'photo.jpg', parentId: 'folder-dst' });
      mockFsNodes = [node, conflict];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('file-src', 'folder-dst');
      });

      // Assert
      expect(result.current.replaceConfirm.opened).toBe(true);
      expect(mockCreateFile).not.toHaveBeenCalled();
    });

    it('calls fileSystem.createFolder for folder nodes', async () => {
      // Arrange
      const folder = makeFolderNode({ id: 'folder-src', name: 'Documents', parentId: null });
      mockFsNodes = [folder];
      mockGetChildren.mockReturnValue([]);
      const newFolder = { id: 'new-folder-id', name: 'Documents' };
      mockCreateFolder.mockResolvedValue(newFolder);
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('folder-src', 'folder-dst');
      });

      // Assert
      expect(mockCreateFolder).toHaveBeenCalledWith(
        'Documents',
        'folder-dst',
        undefined,
        undefined,
      );
    });

    it('recursively copies folder children via getChildren', async () => {
      // Arrange
      const folder = makeFolderNode({ id: 'folder-src' });
      const child = makeFileNode({
        id: 'child-file',
        name: 'readme.md',
        parentId: 'folder-src',
        content: 'hello',
      });
      mockFsNodes = [folder, child];
      const newFolder = { id: 'new-folder-id' };
      mockCreateFolder.mockResolvedValue(newFolder);
      mockGetChildren.mockReturnValue([child]);
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('folder-src', 'folder-dst');
      });

      // Assert
      expect(mockGetChildren).toHaveBeenCalledWith('folder-src');
      expect(mockCreateFile).toHaveBeenCalledWith('readme.md', 'hello', 'new-folder-id');
    });
  });

  describe('handleReplaceConfirm', () => {
    it('returns false when no pending operation', async () => {
      // Arrange
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      let success = true;
      await act(async () => {
        success = await result.current.handleReplaceConfirm(true);
      });

      // Assert
      expect(success).toBe(false);
    });

    it('executes move with replace and closes modal when confirmed', async () => {
      // Arrange
      const node = makeFileNode({ id: 'file-1', name: 'photo.jpg', parentId: 'folder-src' });
      const conflict = makeFileNode({
        id: 'conflict-1',
        name: 'photo.jpg',
        parentId: 'folder-dst',
      });
      mockFsNodes = [node, conflict];
      const useFileOperations = await getHook();

      // Act: first trigger the conflict, then confirm replace
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.moveNode('file-1', 'folder-dst');
      });
      expect(result.current.replaceConfirm.opened).toBe(true);

      await act(async () => {
        await result.current.handleReplaceConfirm(true);
      });

      // Assert
      expect(mockMove).toHaveBeenCalledWith('file-1', 'folder-dst');
      expect(result.current.replaceConfirm.opened).toBe(false);
      expect(result.current.replaceConfirm.pending).toBeNull();
    });

    it('closes modal without executing when replace=false on copy conflict', async () => {
      // Arrange
      const node = makeFileNode({ id: 'file-1', name: 'photo.jpg', parentId: 'folder-src' });
      const conflict = makeFileNode({
        id: 'conflict-1',
        name: 'photo.jpg',
        parentId: 'folder-dst',
      });
      mockFsNodes = [node, conflict];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.copyNode('file-1', 'folder-dst');
      });
      await act(async () => {
        await result.current.handleReplaceConfirm(false);
      });

      // Assert — replace=false means skip, not delete existing
      expect(result.current.replaceConfirm.opened).toBe(false);
    });
  });

  describe('hideReplaceConfirm', () => {
    it('sets opened=false and clears pending', async () => {
      // Arrange
      const node = makeFileNode({ id: 'file-1', name: 'photo.jpg', parentId: 'folder-src' });
      const conflict = makeFileNode({
        id: 'conflict-1',
        name: 'photo.jpg',
        parentId: 'folder-dst',
      });
      mockFsNodes = [node, conflict];
      const useFileOperations = await getHook();

      // Act
      const { result } = renderHook(() => useFileOperations());
      await act(async () => {
        await result.current.moveNode('file-1', 'folder-dst');
      });
      expect(result.current.replaceConfirm.opened).toBe(true);

      act(() => {
        result.current.hideReplaceConfirm();
      });

      // Assert
      expect(result.current.replaceConfirm.opened).toBe(false);
      expect(result.current.replaceConfirm.pending).toBeNull();
    });
  });
});
