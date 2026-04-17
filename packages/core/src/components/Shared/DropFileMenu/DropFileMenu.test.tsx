// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithMantine } from '../../../test/Utils/renderWithMantine';
import type { FSNode } from '../../../types/FileSystemTypes';
import DropFileMenu from './DropFileMenu';

const mockMoveNode = vi.fn();
const mockCopyNode = vi.fn();
const mockFindExistingNode = vi.fn<() => FSNode | undefined>(() => undefined);
const mockShowReplaceConfirm = vi.fn();
const mockHideReplaceConfirm = vi.fn();
const mockHandleReplaceConfirm = vi.fn();

let mockReplaceConfirm = {
  opened: false,
  pending: null as null | { node: FSNode; action: 'move' | 'copy'; targetFolderId: string | null },
};

vi.mock('../../../hooks/useFileOperations', () => ({
  useFileOperations: vi.fn(() => ({
    moveNode: mockMoveNode,
    copyNode: mockCopyNode,
    findExistingNode: mockFindExistingNode,
    get replaceConfirm() {
      return mockReplaceConfirm;
    },
    showReplaceConfirm: mockShowReplaceConfirm,
    hideReplaceConfirm: mockHideReplaceConfirm,
    handleReplaceConfirm: mockHandleReplaceConfirm,
  })),
}));

// ContextMenuAnchor is just a positioning anchor — render a stub
vi.mock('../../ContextMenu/ContextMenuAnchor', () => ({
  default: () => <div data-testid="context-menu-anchor" />,
}));

const makeFileNode = (overrides: Partial<FSNode> = {}): FSNode =>
  ({
    id: 'file-1',
    name: 'photo.jpg',
    type: 'file',
    parentId: 'folder-src',
    ...overrides,
  }) as FSNode;

const defaultProps = {
  opened: true,
  position: { x: 100, y: 200 },
  sourceNode: makeFileNode(),
  sourcePath: '/home/Desktop',
  targetFolderId: 'folder-dst',
  targetPath: '/home/Documents',
  onClose: vi.fn(),
};

describe('DropFileMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockReplaceConfirm = { opened: false, pending: null };
    mockMoveNode.mockResolvedValue(true);
    mockCopyNode.mockResolvedValue(true);
    mockFindExistingNode.mockReturnValue(undefined);
  });

  const renderMenu = (props = defaultProps) => {
    return render(<DropFileMenu {...props} />, { wrapper: renderWithMantine });
  };

  it('returns null when sourceNode is null', () => {
    // Act
    renderMenu({ ...defaultProps, sourceNode: null as unknown as FSNode });

    // Assert
    expect(screen.queryByTestId('drop-file-menu')).toBeNull();
    expect(screen.queryByTestId('drop-file-menu-move')).toBeNull();
  });

  it('shows Move, Copy and Cancel menu items when opened=true', () => {
    // Act
    renderMenu();

    // Assert
    expect(screen.getByTestId('drop-file-menu-move')).toBeInTheDocument();
    expect(screen.getByTestId('drop-file-menu-copy')).toBeInTheDocument();
    expect(screen.getByTestId('drop-file-menu-cancel')).toBeInTheDocument();
  });

  it('shows the menu dropdown container', () => {
    // Act
    renderMenu();

    // Assert
    expect(screen.getByTestId('drop-file-menu')).toBeInTheDocument();
  });

  it('calls moveNode and onClose when Move is clicked and no conflict', async () => {
    // Arrange
    mockMoveNode.mockResolvedValue(true);

    // Act
    renderMenu();
    fireEvent.click(screen.getByTestId('drop-file-menu-move'));

    // Assert
    await waitFor(() => {
      expect(mockMoveNode).toHaveBeenCalledWith('file-1', 'folder-dst');
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('calls copyNode and onClose when Copy is clicked and no conflict', async () => {
    // Arrange
    mockCopyNode.mockResolvedValue(true);

    // Act
    renderMenu();
    fireEvent.click(screen.getByTestId('drop-file-menu-copy'));

    // Assert
    await waitFor(() => {
      expect(mockCopyNode).toHaveBeenCalledWith('file-1', 'folder-dst');
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('calls onClose when Cancel is clicked', () => {
    // Act
    renderMenu();
    fireEvent.click(screen.getByTestId('drop-file-menu-cancel'));

    // Assert
    expect(defaultProps.onClose).toHaveBeenCalled();
    expect(mockMoveNode).not.toHaveBeenCalled();
    expect(mockCopyNode).not.toHaveBeenCalled();
  });

  it('calls showReplaceConfirm when Move is clicked and a same-name node exists at target', async () => {
    // Arrange
    const conflictNode = makeFileNode({
      id: 'conflict',
      name: 'photo.jpg',
      parentId: 'folder-dst',
    });
    mockFindExistingNode.mockReturnValue(conflictNode);

    // Act
    renderMenu();
    fireEvent.click(screen.getByTestId('drop-file-menu-move'));

    // Assert
    await waitFor(() => {
      expect(mockShowReplaceConfirm).toHaveBeenCalledWith(conflictNode, 'move', 'folder-dst');
      expect(mockMoveNode).not.toHaveBeenCalled();
    });
  });

  it('calls showReplaceConfirm when Copy is clicked and a same-name node exists at target', async () => {
    // Arrange
    const conflictNode = makeFileNode({
      id: 'conflict',
      name: 'photo.jpg',
      parentId: 'folder-dst',
    });
    mockFindExistingNode.mockReturnValue(conflictNode);

    // Act
    renderMenu();
    fireEvent.click(screen.getByTestId('drop-file-menu-copy'));

    // Assert
    await waitFor(() => {
      expect(mockShowReplaceConfirm).toHaveBeenCalledWith(conflictNode, 'copy', 'folder-dst');
      expect(mockCopyNode).not.toHaveBeenCalled();
    });
  });

  it('shows replace modal when replaceConfirm.opened=true', () => {
    // Arrange
    mockReplaceConfirm = {
      opened: true,
      pending: { node: makeFileNode(), action: 'move', targetFolderId: 'folder-dst' },
    };

    // Act
    renderMenu();

    // Assert
    expect(screen.getByTestId('replace-file-modal')).toBeInTheDocument();
  });

  it('calls handleReplaceConfirm(true) and onClose when Yes Replace clicked', async () => {
    // Arrange
    mockReplaceConfirm = {
      opened: true,
      pending: { node: makeFileNode(), action: 'move', targetFolderId: 'folder-dst' },
    };
    mockHandleReplaceConfirm.mockResolvedValue(true);

    // Act
    renderMenu();
    // The replace modal has a "Yes Replace" button — i18n returns key
    fireEvent.click(screen.getByText('common:messages.yesReplace'));

    // Assert
    await waitFor(() => {
      expect(mockHandleReplaceConfirm).toHaveBeenCalledWith(true);
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('calls handleReplaceConfirm(false) and onClose when No clicked in modal', async () => {
    // Arrange
    mockReplaceConfirm = {
      opened: true,
      pending: { node: makeFileNode(), action: 'copy', targetFolderId: 'folder-dst' },
    };
    mockHandleReplaceConfirm.mockResolvedValue(false);

    // Act
    renderMenu();
    fireEvent.click(screen.getByText('common:buttons.no'));

    // Assert
    await waitFor(() => {
      expect(mockHandleReplaceConfirm).toHaveBeenCalledWith(false);
      expect(defaultProps.onClose).toHaveBeenCalled();
    });
  });

  it('does not show menu when opened=false', () => {
    // Act
    renderMenu({ ...defaultProps, opened: false });

    // Assert
    expect(screen.queryByTestId('drop-file-menu')).toBeNull();
  });
});
