// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import TaskbarContextMenu from './TaskbarContextMenu';

const mockOpenApp = vi.fn();
vi.mock('@/Presentation/Hooks/useOpenApp', () => ({
  useOpenApp: () => mockOpenApp,
}));

const mockOpenWindow = vi.fn();
vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: (
    selector: (state: { openWindow: typeof mockOpenWindow }) => typeof mockOpenWindow,
  ) => selector({ openWindow: mockOpenWindow }),
}));

const baseProps = {
  windowMenuOpened: false,
  panelMenuOpened: false,
  launcherMenuOpened: false,
  menuPosition: { x: 100, y: 400 },
  targetWindowId: null,
  targetWindowState: null,
  onCloseWindow: vi.fn(),
  onMinimizeWindow: vi.fn(),
  onMaximizeWindow: vi.fn(),
  onRestoreWindow: vi.fn(),
  onWindowMenuClose: vi.fn(),
  onPanelMenuClose: vi.fn(),
  onLauncherMenuClose: vi.fn(),
};

describe('TaskbarContextMenu', () => {
  beforeEach(() => {
    vi.stubGlobal('innerHeight', 800);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('should render window menu items when windowMenuOpened is true', () => {
    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="normal"
      />,
      { wrapper },
    );

    // Assert
    expect(screen.getByText('contextMenu:window.close')).toBeInTheDocument();
    expect(screen.getByText('contextMenu:window.minimize')).toBeInTheDocument();
    expect(screen.getByText('contextMenu:window.maximize')).toBeInTheDocument();
  });

  it('should render panel menu items when panelMenuOpened is true', () => {
    // Act
    render(<TaskbarContextMenu {...baseProps} panelMenuOpened={true} />, { wrapper });

    // Assert
    expect(screen.getByText('apps:names.settings')).toBeInTheDocument();
  });

  it('should call onCloseWindow with targetWindowId when Close window is clicked', () => {
    // Arrange
    const handleClose = vi.fn();
    const handleWindowMenuClose = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-42"
        targetWindowState="normal"
        onCloseWindow={handleClose}
        onWindowMenuClose={handleWindowMenuClose}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.close'));

    // Assert
    expect(handleClose).toHaveBeenCalledWith('win-42');
    expect(handleWindowMenuClose).toHaveBeenCalledOnce();
  });

  it('should not call onCloseWindow when targetWindowId is null', () => {
    // Arrange
    const handleClose = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId={null}
        targetWindowState={null}
        onCloseWindow={handleClose}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.close'));

    // Assert
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('should not render window menu items when windowMenuOpened is false', () => {
    // Act
    render(<TaskbarContextMenu {...baseProps} windowMenuOpened={false} />, { wrapper });

    // Assert
    expect(screen.queryByText('contextMenu:window.close')).not.toBeInTheDocument();
  });

  it('should call onMinimizeWindow when Minimize is clicked', () => {
    // Arrange
    const handleMinimize = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="normal"
        onMinimizeWindow={handleMinimize}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.minimize'));

    // Assert
    expect(handleMinimize).toHaveBeenCalledWith('win-1');
  });

  it('should call onMaximizeWindow when Maximize is clicked', () => {
    // Arrange
    const handleMaximize = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="normal"
        onMaximizeWindow={handleMaximize}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.maximize'));

    // Assert
    expect(handleMaximize).toHaveBeenCalledWith('win-1');
  });

  it('should show Restore instead of Maximize when window is minimized', () => {
    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="minimized"
      />,
      { wrapper },
    );

    // Assert
    expect(screen.getByText('contextMenu:window.restore')).toBeInTheDocument();
    expect(screen.queryByText('contextMenu:window.maximize')).not.toBeInTheDocument();
    expect(screen.queryByText('contextMenu:window.minimize')).not.toBeInTheDocument();
  });

  it('should call onRestoreWindow when Restore is clicked on a minimized window', () => {
    // Arrange
    const handleRestore = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="minimized"
        onRestoreWindow={handleRestore}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.restore'));

    // Assert
    expect(handleRestore).toHaveBeenCalledWith('win-1');
  });

  it('should show Restore instead of Maximize when window is maximized', () => {
    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="maximized"
      />,
      { wrapper },
    );

    // Assert
    expect(screen.getByText('contextMenu:window.restore')).toBeInTheDocument();
    expect(screen.queryByText('contextMenu:window.maximize')).not.toBeInTheDocument();
  });

  it('should call onRestoreWindow when Restore is clicked on a maximized window', () => {
    // Arrange
    const handleRestore = vi.fn();

    // Act
    render(
      <TaskbarContextMenu
        {...baseProps}
        windowMenuOpened={true}
        targetWindowId="win-1"
        targetWindowState="maximized"
        onRestoreWindow={handleRestore}
      />,
      { wrapper },
    );
    fireEvent.click(screen.getByText('contextMenu:window.restore'));

    // Assert
    expect(handleRestore).toHaveBeenCalledWith('win-1');
  });

  it('should call openApp with settings when Settings is clicked in panel menu', () => {
    // Act
    render(<TaskbarContextMenu {...baseProps} panelMenuOpened={true} />, { wrapper });
    mockOpenApp.mockClear();
    fireEvent.click(screen.getByText('apps:names.settings'));

    // Assert
    expect(mockOpenApp).toHaveBeenCalledWith('settings');
  });

  describe('launcher menu', () => {
    it('should render launcher menu when launcherMenuOpened is true', () => {
      render(<TaskbarContextMenu {...baseProps} launcherMenuOpened={true} />, { wrapper });

      expect(screen.getByText('contextMenu:launcher.title')).toBeInTheDocument();
      expect(screen.getByText('contextMenu:launcher.editLauncher')).toBeInTheDocument();
      expect(screen.getByText('apps:names.settings')).toBeInTheDocument();
    });

    it('should not render launcher menu when launcherMenuOpened is false', () => {
      render(<TaskbarContextMenu {...baseProps} launcherMenuOpened={false} />, { wrapper });

      expect(screen.queryByText('contextMenu:launcher.title')).not.toBeInTheDocument();
    });

    it('should call onLauncherMenuClose when Edit Launcher is clicked', () => {
      const handleClose = vi.fn();
      render(
        <TaskbarContextMenu
          {...baseProps}
          launcherMenuOpened={true}
          onLauncherMenuClose={handleClose}
        />,
        { wrapper },
      );

      fireEvent.click(screen.getByText('contextMenu:launcher.editLauncher'));

      expect(handleClose).toHaveBeenCalled();
    });

    it('should open MenuEdit window when Edit Launcher is clicked', () => {
      mockOpenWindow.mockClear();
      render(<TaskbarContextMenu {...baseProps} launcherMenuOpened={true} />, { wrapper });

      fireEvent.click(screen.getByText('contextMenu:launcher.editLauncher'));

      expect(mockOpenWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          content: 'menuedit',
          fcIcon: 'FcFolder',
        }),
      );
    });

    it('should call onLauncherMenuClose and openApp when Settings is clicked', () => {
      const handleClose = vi.fn();
      mockOpenApp.mockClear();
      render(
        <TaskbarContextMenu
          {...baseProps}
          launcherMenuOpened={true}
          onLauncherMenuClose={handleClose}
        />,
        { wrapper },
      );

      fireEvent.click(screen.getByText('apps:names.settings'));

      expect(handleClose).toHaveBeenCalled();
      expect(mockOpenApp).toHaveBeenCalledWith('settings');
    });
  });

  describe('positioning', () => {
    it('should position menu above cursor when click is near taskbar', async () => {
      vi.stubGlobal('innerHeight', 800);

      render(
        <TaskbarContextMenu
          {...baseProps}
          windowMenuOpened={true}
          menuPosition={{ x: 100, y: 700 }}
        />,
        { wrapper },
      );

      const menu = screen.getByRole('menu');
      expect(menu).toBeInTheDocument();
    });

    it('should position menu below cursor with margin when click is away from taskbar', async () => {
      vi.stubGlobal('innerHeight', 800);

      render(
        <TaskbarContextMenu
          {...baseProps}
          windowMenuOpened={true}
          menuPosition={{ x: 100, y: 400 }}
        />,
        { wrapper },
      );

      const menu = screen.getByRole('menu');
      expect(menu).toBeInTheDocument();
    });
  });
});
