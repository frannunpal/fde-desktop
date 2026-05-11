// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useGlobalDropHandler } from './useGlobalDropHandler';

const mockFsNodes = [
  { id: 'file-1', name: 'photo.jpg', type: 'file', parentId: 'folder-src', mimeType: 'image/jpeg' },
  { id: 'folder-1', name: 'Documents', type: 'folder', parentId: 'root' },
];

const mockWindows = [{ id: 'win-1', isOpen: true, x: 100, y: 100, width: 800, height: 600 }];

const mockSetPendingFsDrop = vi.fn();
const mockCloseWindow = vi.fn();
const mockOpenApp = vi.fn();
const mockShowDesktopDropMenu = vi.fn();

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (state: unknown) => unknown) => {
    const state = {
      fsNodes: mockFsNodes,
      windows: mockWindows,
      desktopFolderId: 'desktop-folder',
      setPendingFsDrop: mockSetPendingFsDrop,
      closeWindow: mockCloseWindow,
    };
    return selector(state);
  }),
}));

vi.mock('./useOpenApp', () => ({
  useOpenApp: vi.fn(() => mockOpenApp),
}));

vi.mock('../utils/getAppIdForMime', () => ({
  getAppIdForMime: vi.fn((node: { mimeType: string; id: string }) => {
    if (node.mimeType === 'image/jpeg') {
      return { appId: 'image-viewer', contentData: { nodeId: node.id } };
    }
    return null;
  }),
}));

const position = { x: 200, y: 300 };

describe('useGlobalDropHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const getHandler = () => {
    const { result } = renderHook(() =>
      useGlobalDropHandler({ showDesktopDropMenu: mockShowDesktopDropMenu }),
    );
    return result.current;
  };

  describe('drop on filesystem-folder', () => {
    it('calls setPendingFsDrop with nodeId and targetFolderId', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = { type: 'filesystem-folder', id: 'folder-dst' } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockSetPendingFsDrop).toHaveBeenCalledWith({
        nodeId: 'file-1',
        targetFolderId: 'folder-dst',
        position,
      });
    });
  });

  describe('drop on desktop', () => {
    it('calls showDesktopDropMenu when sourceType is not desktop', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = { type: 'desktop', id: 'desktop-folder' } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockShowDesktopDropMenu).toHaveBeenCalledWith({
        nodeId: 'file-1',
        targetFolderId: 'desktop-folder',
        position,
      });
    });

    it('does nothing when sourceType is desktop', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'desktop' } as never;
      const target = { type: 'desktop', id: 'desktop-folder' } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockShowDesktopDropMenu).not.toHaveBeenCalled();
      expect(mockSetPendingFsDrop).not.toHaveBeenCalled();
    });
  });

  describe('drop on window — files app', () => {
    it('routes to setPendingFsDrop when target appId is "files"', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = {
        type: 'window',
        id: 'window-drop-win-1',
        metadata: { appId: 'files', isCompatible: true, currentFolderId: 'folder-dst' },
      } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockSetPendingFsDrop).toHaveBeenCalledWith({
        nodeId: 'file-1',
        targetFolderId: 'folder-dst',
        position,
      });
      expect(mockOpenApp).not.toHaveBeenCalled();
    });

    it('uses "root" as targetFolderId when currentFolderId is null', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = {
        type: 'window',
        id: 'window-drop-win-1',
        metadata: { appId: 'files', isCompatible: true, currentFolderId: null },
      } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockSetPendingFsDrop).toHaveBeenCalledWith({
        nodeId: 'file-1',
        targetFolderId: 'root',
        position,
      });
    });
  });

  describe('drop on window — other compatible app', () => {
    it('closes and reopens the existing window with file content', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = {
        type: 'window',
        id: 'window-drop-win-1',
        metadata: { appId: 'image-viewer', isCompatible: true },
      } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockCloseWindow).toHaveBeenCalledWith('win-1');
      expect(mockOpenApp).toHaveBeenCalledWith('image-viewer', {
        contentData: { nodeId: 'file-1' },
        position: { x: 100, y: 100 },
        size: { width: 800, height: 600 },
      });
    });

    it('does nothing when isCompatible is false', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'file-1', sourceType: 'files' } as never;
      const target = {
        type: 'window',
        id: 'window-drop-win-1',
        metadata: { appId: 'image-viewer', isCompatible: false },
      } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockOpenApp).not.toHaveBeenCalled();
      expect(mockCloseWindow).not.toHaveBeenCalled();
    });

    it('does nothing when dropped node is not found', () => {
      // Arrange
      const handler = getHandler();
      const item = { id: 'nonexistent', sourceType: 'files' } as never;
      const target = {
        type: 'window',
        id: 'window-drop-win-1',
        metadata: { appId: 'image-viewer', isCompatible: true },
      } as never;

      // Act
      handler(item, target, position);

      // Assert
      expect(mockOpenApp).not.toHaveBeenCalled();
    });
  });
});
