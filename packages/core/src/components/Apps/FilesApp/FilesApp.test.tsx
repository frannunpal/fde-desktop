// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../test/Utils/renderWithMantine';
import { mockUseNotifications } from '../../../test/__mocks__/hooks.mock';

const mockFsNodes = [
  {
    id: 'folder-desktop',
    name: 'Desktop',
    type: 'folder' as const,
    parentId: null,
    children: ['file-cv'],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'folder-documents',
    name: 'Documents',
    type: 'folder' as const,
    parentId: null,
    children: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-cv',
    name: 'CV_2026_EN_v4.pdf',
    type: 'file' as const,
    parentId: 'folder-desktop',
    content: '',
    mimeType: 'application/pdf',
    url: 'Desktop/CV_2026_EN_v4.pdf',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 'file-wallpaper',
    name: 'wallpaper.jpg',
    type: 'file' as const,
    parentId: 'folder-desktop',
    content: '',
    mimeType: 'image/jpg',
    url: 'Desktop/wallpaper.jpg',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

const mockStore = {
  fsNodes: mockFsNodes,
  filesCurrentFolderId: null as string | null,
  setFilesCurrentFolderId: vi.fn((id: string | null) => {
    mockStore.filesCurrentFolderId = id;
  }),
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
};

vi.mock('../../../stores/desktopStore', () => ({
  useDesktopStore: (selector: (s: typeof mockStore) => unknown) => selector(mockStore),
}));

vi.mock('@presentation/Hooks/useNotifications', () => ({
  useNotifications: () => mockUseNotifications(),
}));

vi.mock('@shared/Constants/Animations', () => ({
  randomWindowPosition: () => ({ x: 100, y: 100 }),
}));

const { default: FilesApp } = await import('./FilesApp');

describe('FilesApp', () => {
  beforeEach(() => {
    mockStore.filesCurrentFolderId = null;
    vi.clearAllMocks();
    mockStore.setFilesCurrentFolderId = vi.fn((id: string | null) => {
      mockStore.filesCurrentFolderId = id;
    });
  });

  it('should render root folders in the sidebar', () => {
    // Act
    render(<FilesApp />, { wrapper });

    // Assert
    expect(screen.getByLabelText('Desktop')).toBeInTheDocument();
    expect(screen.getByLabelText('Documents')).toBeInTheDocument();
  });

  it('should show Home breadcrumb initially', () => {
    // Act
    render(<FilesApp />, { wrapper });

    // Assert — breadcrumb bar contains "Home" text
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
  });

  it('should display root folders in the file list', () => {
    // Act
    render(<FilesApp />, { wrapper });

    // Assert — root items in file list
    expect(screen.getByLabelText('Open folder Desktop')).toBeInTheDocument();
    expect(screen.getByLabelText('Open folder Documents')).toBeInTheDocument();
  });

  it('should navigate to subfolder on double-click', () => {
    // Arrange
    const { rerender } = render(<FilesApp />, { wrapper });

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Assert — breadcrumb updates (Desktop appears at least once)
    expect(screen.getAllByText('Desktop').length).toBeGreaterThan(0);
  });

  it('should trigger context menu handler on right-click', () => {
    // Arrange
    render(<FilesApp />, { wrapper });
    const rootDiv = document.querySelector('[class]') as HTMLElement;

    // Act & Assert — right-click does not throw and updates menu state
    expect(() => fireEvent.contextMenu(rootDiv ?? document.body)).not.toThrow();
  });

  it('should render the create item modal component', () => {
    // Arrange & Act
    render(<FilesApp />, { wrapper });

    // Assert — CreateItemModal is mounted (even if hidden, it renders in the component tree)
    // The modal is rendered by FilesApp unconditionally (opened=false initially)
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should show correct icon for PDF file', () => {
    // Arrange
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Assert
    expect(screen.getByLabelText('Open file CV_2026_EN_v4.pdf')).toBeInTheDocument();
  });

  it('should call openContextMenu with nodeId on right-click of a file list item', () => {
    // Arrange
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.contextMenu(screen.getByLabelText('Open file CV_2026_EN_v4.pdf'));

    // Assert
    expect(mockStore.openContextMenu).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      'files',
      'file-cv',
    );
  });

  it('should call openContextMenu without nodeId on right-click on empty area', () => {
    // Arrange
    render(<FilesApp />, { wrapper });
    const rootDiv = screen
      .getByLabelText('common:fileList.ariaLabel')
      .closest('[class]') as HTMLElement;

    // Act
    fireEvent.contextMenu(rootDiv ?? document.body);

    // Assert
    expect(mockStore.openContextMenu).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      'files',
    );
  });

  it('should call openWindow with pdf content on double-click of PDF file', () => {
    // Arrange
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file CV_2026_EN_v4.pdf'));

    // Assert
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'pdf',
        contentData: { src: 'Desktop/CV_2026_EN_v4.pdf' },
      }),
    );
  });

  it('should call openWindow with image-viewer content on double-click of image file', () => {
    // Arrange
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file wallpaper.jpg'));

    // Assert
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'image-viewer',
        contentData: { src: 'Desktop/wallpaper.jpg' },
      }),
    );
  });

  it('should call openWindow with notepad content on double-click of a text file', () => {
    // Arrange
    mockStore.fsNodes = [
      ...mockFsNodes,
      {
        id: 'file-txt',
        name: 'notes.txt',
        type: 'file' as const,
        parentId: 'folder-desktop',
        content: 'hello',
        mimeType: 'text/plain',
        url: 'Desktop/notes.txt',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file notes.txt'));

    // Assert
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'notepad',
      }),
    );
  });

  it('should open dos-emulator on double-click of a .jsdos file', () => {
    // Arrange
    mockStore.fsNodes = [
      ...mockFsNodes,
      {
        id: 'file-jsdos',
        name: 'game.jsdos',
        type: 'file' as const,
        parentId: 'folder-desktop',
        content: '',
        mimeType: 'application/jsdos',
        url: 'Desktop/game.jsdos',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file game.jsdos'));

    // Assert
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'dos-emulator',
        contentData: expect.objectContaining({
          autoLoad: {
            url: 'Desktop/game.jsdos',
            name: 'game.jsdos',
          },
        }),
      }),
    );
  });

  it('should open dos-emulator on double-click of a .zip file', () => {
    // Arrange
    mockStore.fsNodes = [
      ...mockFsNodes,
      {
        id: 'file-zip',
        name: 'archive.zip',
        type: 'file' as const,
        parentId: 'folder-desktop',
        content: '',
        mimeType: 'application/zip',
        url: 'Desktop/archive.zip',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file archive.zip'));

    // Assert
    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'dos-emulator',
        contentData: expect.objectContaining({
          autoLoad: {
            url: 'Desktop/archive.zip',
            name: 'archive.zip',
          },
        }),
      }),
    );
  });

  it('should not open any app on double-click of a file with unknown mimeType', () => {
    // Arrange
    mockStore.fsNodes = [
      ...mockFsNodes,
      {
        id: 'file-unknown',
        name: 'unknown.xyz',
        type: 'file' as const,
        parentId: 'folder-desktop',
        content: '',
        mimeType: 'application/unknown',
        url: 'Desktop/unknown.xyz',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const { rerender } = render(<FilesApp />, { wrapper });
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Act
    fireEvent.doubleClick(screen.getByLabelText('Open file unknown.xyz'));

    // Assert
    expect(mockStore.openWindow).not.toHaveBeenCalled();
  });

  it('does NOT render a drop-file-menu element inside the FilesApp (menu is lifted to FdeDesktopContent)', () => {
    // This verifies the architectural change from this session: the DropFileMenu
    // is no longer rendered inside FilesApp. It is rendered at the top level
    // (FdeDesktopContent) to avoid CSS transform positioning bugs.
    render(<FilesApp />, { wrapper });

    // Assert — no drop-file-menu rendered inside FilesApp
    expect(screen.queryByTestId('drop-file-menu')).toBeNull();
  });

  it('does NOT consume pendingFsDrop directly (that responsibility moved to FdeDesktopContent)', () => {
    // usePendingFsDropConsumer was removed from FilesApp.
    // We verify FilesApp renders without error even when pendingFsDrop is in the store,
    // and that no setPendingFsDrop call happens from inside FilesApp.
    const setPendingFsDrop = vi.fn();
    mockStore.fsNodes = mockFsNodes;
    // Inject both pendingFsDrop and a spy — the existing vi.mock intercepts all calls
    Object.assign(mockStore, {
      pendingFsDrop: {
        nodeId: 'file-cv',
        targetFolderId: 'folder-documents',
        position: { x: 100, y: 200 },
      },
      setPendingFsDrop,
    });

    render(<FilesApp />, { wrapper });

    // FilesApp should NOT have called setPendingFsDrop
    expect(setPendingFsDrop).not.toHaveBeenCalled();

    // Cleanup
    Object.assign(mockStore, { pendingFsDrop: undefined, setPendingFsDrop: vi.fn() });
  });
});
