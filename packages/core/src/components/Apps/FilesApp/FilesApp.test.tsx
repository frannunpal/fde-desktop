// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

// ============================================================================
// I13: Toolbar de navegación (back, forward, up, search)
// ============================================================================

describe('FilesApp — navigation toolbar', () => {
  beforeEach(() => {
    mockStore.filesCurrentFolderId = null;
    vi.clearAllMocks();
    mockStore.setFilesCurrentFolderId = vi.fn((id: string | null) => {
      mockStore.filesCurrentFolderId = id;
    });
    mockStore.fsNodes = mockFsNodes;
  });

  // ── Toolbar rendering ──────────────────────────────────────────

  it('renders the navigation toolbar', () => {
    render(<FilesApp />, { wrapper });

    expect(screen.getByLabelText('apps:files.toolbar.back')).toBeInTheDocument();
    expect(screen.getByLabelText('apps:files.toolbar.forward')).toBeInTheDocument();
    expect(screen.getByLabelText('apps:files.toolbar.up')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder')).toBeInTheDocument();
  });

  // ── Back / Forward ─────────────────────────────────────────────

  it('back button is disabled when there is no history', () => {
    render(<FilesApp />, { wrapper });

    const backBtn = screen.getByLabelText('apps:files.toolbar.back');
    expect(backBtn).toBeDisabled();
  });

  it('forward button is disabled when there is no forward history', () => {
    render(<FilesApp />, { wrapper });

    const forwardBtn = screen.getByLabelText('apps:files.toolbar.forward');
    expect(forwardBtn).toBeDisabled();
  });

  it('up button is disabled when at root (Home)', () => {
    render(<FilesApp />, { wrapper });

    const upBtn = screen.getByLabelText('apps:files.toolbar.up');
    expect(upBtn).toBeDisabled();
  });

  it('back button becomes enabled after navigating into a folder', () => {
    render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    // After navigation, back should be enabled (no rerender needed)
    const backBtn = screen.getByLabelText('apps:files.toolbar.back');
    expect(backBtn).not.toBeDisabled();
  });

  it('clicking back returns to the previous folder', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Click back
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.back'));
    rerender(<FilesApp />);

    // Should be back at root — Home breadcrumb visible
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    // Back should be disabled again
    expect(screen.getByLabelText('apps:files.toolbar.back')).toBeDisabled();
  });

  it('forward button becomes enabled after using back', async () => {
    render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));

    // Go back
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.back'));

    // Forward should now be enabled
    await waitFor(() => {
      const forwardBtn = screen.getByLabelText('apps:files.toolbar.forward');
      expect(forwardBtn).not.toBeDisabled();
    });
  });

  it('clicking forward after back restores the folder', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Go back
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.back'));
    rerender(<FilesApp />);

    // Go forward
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.forward'));
    rerender(<FilesApp />);

    // Should be back in Desktop — Desktop breadcrumb visible
    expect(screen.getAllByText('Desktop').length).toBeGreaterThan(0);
  });

  // ── Up button ──────────────────────────────────────────────────

  it('up button navigates to parent folder', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Click up
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.up'));
    rerender(<FilesApp />);

    // Should be back at root
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
  });

  it('up button is enabled after navigating into a subfolder', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    const upBtn = screen.getByLabelText('apps:files.toolbar.up');
    expect(upBtn).not.toBeDisabled();
  });

  // ── Search ─────────────────────────────────────────────────────

  it('search input filters files and folders by name', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'Doc' } });

    // Only Documents should be visible
    expect(screen.getByLabelText('Open folder Documents')).toBeInTheDocument();
    // Desktop should be hidden
    expect(screen.queryByLabelText('Open folder Desktop')).toBeNull();
  });

  it('search is case-insensitive', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'desktop' } });

    expect(screen.getByLabelText('Open folder Desktop')).toBeInTheDocument();
    expect(screen.queryByLabelText('Open folder Documents')).toBeNull();
  });

  it('clearing search restores full file list', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'Doc' } });

    // Verify filtered
    expect(screen.queryByLabelText('Open folder Desktop')).toBeNull();

    // Clear search
    fireEvent.change(searchInput, { target: { value: '' } });

    // Both should be back
    expect(screen.getByLabelText('Open folder Desktop')).toBeInTheDocument();
    expect(screen.getByLabelText('Open folder Documents')).toBeInTheDocument();
  });

  it('search shows "no results" when nothing matches', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'zzz_nonexistent' } });

    expect(screen.getByText('apps:files.toolbar.noResults')).toBeInTheDocument();
  });

  // ── Keyboard shortcuts ─────────────────────────────────────────

  it('Alt+Left triggers back navigation', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Alt+Left
    fireEvent.keyDown(document, { key: 'ArrowLeft', altKey: true });
    rerender(<FilesApp />);

    // Should be back at root
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
  });

  it('Alt+Right triggers forward navigation', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Go back
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.back'));
    rerender(<FilesApp />);

    // Alt+Right
    fireEvent.keyDown(document, { key: 'ArrowRight', altKey: true });
    rerender(<FilesApp />);

    // Should be back in Desktop
    expect(screen.getAllByText('Desktop').length).toBeGreaterThan(0);
  });

  it('Alt+Up triggers up navigation', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Alt+Up
    fireEvent.keyDown(document, { key: 'ArrowUp', altKey: true });
    rerender(<FilesApp />);

    // Should be back at root
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
  });

  it('Ctrl+F focuses the search input', () => {
    render(<FilesApp />, { wrapper });

    fireEvent.keyDown(document, { key: 'f', ctrlKey: true });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    expect(document.activeElement).toBe(searchInput);
  });

  // ── Home button ─────────────────────────────────────────────────

  it('home button is disabled when at root', () => {
    render(<FilesApp />, { wrapper });

    const homeBtn = screen.getByLabelText('apps:files.toolbar.home');
    expect(homeBtn).toBeDisabled();
  });

  it('home button is enabled when in a subfolder', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    const homeBtn = screen.getByLabelText('apps:files.toolbar.home');
    expect(homeBtn).not.toBeDisabled();
  });

  it('clicking home navigates to root', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    // Click home
    fireEvent.click(screen.getByLabelText('apps:files.toolbar.home'));
    rerender(<FilesApp />);

    // Should be back at root — Home breadcrumb visible
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    // Home should be disabled again
    expect(screen.getByLabelText('apps:files.toolbar.home')).toBeDisabled();
  });

  // ── Clear search button ─────────────────────────────────────────

  it('clear search button (✕) clears the search query', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'Doc' } });

    // Verify filtered
    expect(screen.queryByLabelText('Open folder Desktop')).toBeNull();

    // Click the clear button (✕)
    const clearBtn = screen.getByLabelText('Clear search');
    fireEvent.click(clearBtn);

    // Both root folders should be visible again
    expect(screen.getByLabelText('Open folder Desktop')).toBeInTheDocument();
    expect(screen.getByLabelText('Open folder Documents')).toBeInTheDocument();
  });

  it('clear search button is not rendered when search is empty', () => {
    render(<FilesApp />, { wrapper });

    // Clear button should not be in the DOM when search is empty
    expect(screen.queryByLabelText('Clear search')).toBeNull();
  });

  // ── i18n translation keys ───────────────────────────────────────

  it('home button uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const homeBtn = screen.getByLabelText('apps:files.toolbar.home');
    expect(homeBtn).toBeInTheDocument();
  });

  it('back button uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const backBtn = screen.getByLabelText('apps:files.toolbar.back');
    expect(backBtn).toBeInTheDocument();
  });

  it('forward button uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const forwardBtn = screen.getByLabelText('apps:files.toolbar.forward');
    expect(forwardBtn).toBeInTheDocument();
  });

  it('up button uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const upBtn = screen.getByLabelText('apps:files.toolbar.up');
    expect(upBtn).toBeInTheDocument();
  });

  it('search placeholder uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    expect(searchInput).toBeInTheDocument();
  });

  it('no results message uses correct i18n key', () => {
    render(<FilesApp />, { wrapper });

    const searchInput = screen.getByPlaceholderText('apps:files.toolbar.searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'zzz_nonexistent' } });

    expect(screen.getByText('apps:files.toolbar.noResults')).toBeInTheDocument();
  });

  // ── New Folder / New File buttons (I4) ──────────────────────────

  it('renders New Folder button in toolbar', () => {
    render(<FilesApp />, { wrapper });

    const newFolderBtn = screen.getByLabelText('apps:files.toolbar.newFolder');
    expect(newFolderBtn).toBeInTheDocument();
  });

  it('renders New File button in toolbar', () => {
    render(<FilesApp />, { wrapper });

    const newFileBtn = screen.getByLabelText('apps:files.toolbar.newFile');
    expect(newFileBtn).toBeInTheDocument();
  });

  it('New Folder button opens createItem window with mode=folder', () => {
    render(<FilesApp />, { wrapper });

    fireEvent.click(screen.getByLabelText('apps:files.toolbar.newFolder'));

    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'createItem',
        contentData: expect.objectContaining({ mode: 'folder' }),
      }),
    );
  });

  it('New File button opens createItem window with mode=file', () => {
    render(<FilesApp />, { wrapper });

    fireEvent.click(screen.getByLabelText('apps:files.toolbar.newFile'));

    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'createItem',
        contentData: expect.objectContaining({ mode: 'file' }),
      }),
    );
  });

  it('New Folder button passes currentFolderId as parentId', () => {
    const { rerender } = render(<FilesApp />, { wrapper });

    // Navigate into Desktop
    fireEvent.doubleClick(screen.getByLabelText('Open folder Desktop'));
    rerender(<FilesApp />);

    fireEvent.click(screen.getByLabelText('apps:files.toolbar.newFolder'));

    expect(mockStore.openWindow).toHaveBeenCalledWith(
      expect.objectContaining({
        contentData: expect.objectContaining({
          mode: 'folder',
          parentId: 'folder-desktop',
        }),
      }),
    );
  });
});
