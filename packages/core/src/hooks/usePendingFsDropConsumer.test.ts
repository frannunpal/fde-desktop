// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePendingFsDropConsumer } from './usePendingFsDropConsumer';

const mockSetPendingFsDrop = vi.fn();
let mockPendingFsDrop: {
  nodeId: string;
  targetFolderId: string;
  position: { x: number; y: number };
} | null = null;

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({
      get pendingFsDrop() {
        return mockPendingFsDrop;
      },
      setPendingFsDrop: mockSetPendingFsDrop,
    }),
  ),
}));

describe('usePendingFsDropConsumer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPendingFsDrop = null;
  });

  it('does nothing when pendingFsDrop is null', () => {
    // Arrange
    mockPendingFsDrop = null;
    const onDropMenuOpen = vi.fn();

    // Act
    renderHook(() => usePendingFsDropConsumer('folder-1', onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).not.toHaveBeenCalled();
    expect(mockSetPendingFsDrop).not.toHaveBeenCalled();
  });

  it('calls onDropMenuOpen when targetFolderId matches currentFolderId', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-123',
      targetFolderId: 'folder-abc',
      position: { x: 100, y: 200 },
    };
    const onDropMenuOpen = vi.fn();

    // Act
    renderHook(() => usePendingFsDropConsumer('folder-abc', onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).toHaveBeenCalledOnce();
    expect(onDropMenuOpen).toHaveBeenCalledWith({
      nodeId: 'node-123',
      targetFolderId: 'folder-abc',
      position: { x: 100, y: 200 },
    });
  });

  it('calls setPendingFsDrop(null) after handling the pending drop', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-1',
      targetFolderId: 'folder-1',
      position: { x: 0, y: 0 },
    };
    const onDropMenuOpen = vi.fn();

    // Act
    renderHook(() => usePendingFsDropConsumer('folder-1', onDropMenuOpen));

    // Assert
    expect(mockSetPendingFsDrop).toHaveBeenCalledOnce();
    expect(mockSetPendingFsDrop).toHaveBeenCalledWith(null);
  });

  it('resolves targetFolderId "root" to null in the callback', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-2',
      targetFolderId: 'root',
      position: { x: 50, y: 60 },
    };
    const onDropMenuOpen = vi.fn();

    // Act
    // currentFolderId=null should match 'root'
    renderHook(() => usePendingFsDropConsumer(null, onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).toHaveBeenCalledWith(expect.objectContaining({ targetFolderId: null }));
  });

  it('handles currentFolderId=null matching "root" targetFolderId', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-3',
      targetFolderId: 'root',
      position: { x: 0, y: 0 },
    };
    const onDropMenuOpen = vi.fn();

    // Act
    renderHook(() => usePendingFsDropConsumer(null, onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).toHaveBeenCalledOnce();
    expect(mockSetPendingFsDrop).toHaveBeenCalledWith(null);
  });

  it('does NOT call callback when targetFolderId does not match currentFolderId', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-4',
      targetFolderId: 'folder-xyz',
      position: { x: 0, y: 0 },
    };
    const onDropMenuOpen = vi.fn();

    // Act
    renderHook(() => usePendingFsDropConsumer('folder-abc', onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).not.toHaveBeenCalled();
    expect(mockSetPendingFsDrop).not.toHaveBeenCalled();
  });

  it('does NOT trigger for a non-null currentFolderId when targetFolderId is "root"', () => {
    // Arrange
    mockPendingFsDrop = {
      nodeId: 'node-5',
      targetFolderId: 'root',
      position: { x: 0, y: 0 },
    };
    const onDropMenuOpen = vi.fn();

    // Act — currentFolderId is 'some-folder', not null → should NOT match 'root'
    renderHook(() => usePendingFsDropConsumer('some-folder', onDropMenuOpen));

    // Assert
    expect(onDropMenuOpen).not.toHaveBeenCalled();
  });
});
