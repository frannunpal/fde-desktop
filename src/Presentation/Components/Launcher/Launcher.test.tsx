// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';

vi.mock('framer-motion', () => import('@/Shared/Testing/__mocks__/framer-motion.mock'));
vi.mock('@presentation/Hooks/useAppName', () => ({
  useAppName: (appId: string | undefined) => {
    if (!appId) return '';
    const names: Record<string, string> = {
      notepad: 'Notepad',
      uploader: 'Uploader',
      files: 'Files',
      settings: 'Settings',
      pdf: 'PDF Viewer',
      calendar: 'Calendar',
      storybook: 'Storybook',
      linkedin: 'LinkedIn',
      github: 'GitHub',
      'image-viewer': 'Image Viewer',
      'dos-emulator': 'DOS Emulator',
      doom: 'DOOM',
      terminal: 'Terminal',
      'device-info': 'Device Info',
      menuedit: 'MenuEdit',
      welcome: 'Welcome',
    };
    return names[appId] ?? appId;
  },
}));

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const { default: Launcher } = await import('./Launcher');

describe('Launcher component', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should render the trigger button', () => {
    render(<Launcher />, { wrapper });
    expect(screen.getByLabelText('Launcher')).toBeInTheDocument();
  });

  it('should render a custom icon when fcIcon prop is provided', () => {
    render(<Launcher fcIcon="FcCustom" />, { wrapper });
    expect(screen.getByLabelText('Launcher')).toBeInTheDocument();
  });

  it('should not show the app panel by default', () => {
    render(<Launcher />, { wrapper });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should show the app panel when trigger is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu', { name: 'App launcher' })).toBeInTheDocument();
  });

  it('should show search input when panel is open', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByPlaceholderText('Search apps...')).toBeInTheDocument();
  });

  it('should show predefined folders in the panel', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu', { name: 'App launcher' })).toBeInTheDocument();
  });

  it('should list apps outside folders', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    // Settings is not in any predefined folder
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();
  });

  it('should filter apps by search query', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));

    const searchInput = screen.getByPlaceholderText('Search apps...');
    fireEvent.change(searchInput, { target: { value: 'doom' } });

    const panel = screen.getByRole('menu', { name: 'App launcher' });
    expect(panel).toBeInTheDocument();
  });

  it('should clear search when panel closes', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));

    const searchInput = screen.getByPlaceholderText('Search apps...') as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'doom' } });
    expect(searchInput.value).toBe('doom');

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Launcher'));
    const newSearchInput = screen.getByPlaceholderText('Search apps...') as HTMLInputElement;
    expect(newSearchInput.value).toBe('');
  });

  it('should open a window and close the panel when an app is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    // Settings is not in any predefined folder
    fireEvent.click(screen.getByLabelText('Settings'));
    expect(useDesktopStore.getState().windows).toHaveLength(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should toggle the panel closed when trigger is clicked again', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when clicking outside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when pressing Escape', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should not close the panel when clicking inside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    fireEvent.mouseDown(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('should set aria-expanded on the trigger reflecting panel state', () => {
    render(<Launcher />, { wrapper });
    const trigger = screen.getByLabelText('Launcher');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('should show "No apps found" when search has no results', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));

    const searchInput = screen.getByPlaceholderText('Search apps...');
    fireEvent.change(searchInput, { target: { value: 'nonexistentapp12345' } });

    expect(screen.getByText('No apps found')).toBeInTheDocument();
  });

  it('should focus search input when panel opens', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));

    const searchInput = screen.getByPlaceholderText('Search apps...');
    expect(searchInput).toHaveFocus();
  });

  describe('context menu handling', () => {
    it('should call onContextMenu when panel is closed', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText('Launcher');
      fireEvent.contextMenu(launcherButton);

      expect(onContextMenu).toHaveBeenCalled();
    });

    it('should not call onContextMenu when panel is open', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText('Launcher');

      // Open panel
      fireEvent.click(launcherButton);
      expect(screen.getByRole('menu', { name: 'App launcher' })).toBeInTheDocument();

      // Right-click should close panel, not call onContextMenu
      fireEvent.contextMenu(launcherButton);

      expect(screen.queryByRole('menu', { name: 'App launcher' })).not.toBeInTheDocument();
      expect(onContextMenu).not.toHaveBeenCalled();
    });

    it('should close panel on right-click when panel is open', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText('Launcher');

      // Open panel
      fireEvent.click(launcherButton);
      expect(screen.getByRole('menu', { name: 'App launcher' })).toBeInTheDocument();

      // Right-click should close panel
      fireEvent.contextMenu(launcherButton);
      expect(screen.queryByRole('menu', { name: 'App launcher' })).not.toBeInTheDocument();
    });

    it('should work without onContextMenu prop', () => {
      render(<Launcher />, { wrapper });

      const launcherButton = screen.getByLabelText('Launcher');

      // Should not throw when onContextMenu is not provided
      expect(() => {
        fireEvent.contextMenu(launcherButton);
      }).not.toThrow();
    });
  });

  describe('folder expansion reset', () => {
    it('should start with all folders collapsed when opened', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText('Launcher'));

      // All collapsible sections should start collapsed (aria-expanded="false")
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('should auto-expand matching folders during search', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText('Launcher'));

      const searchInput = screen.getByPlaceholderText('Search apps...');
      fireEvent.change(searchInput, { target: { value: 'doom' } });

      // The Games folder should auto-expand because it contains doom
      const gamesButton = screen.getByRole('button', { name: /games/i });
      expect(gamesButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('should collapse all folders when panel closes', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText('Launcher'));

      // Expand some folders via search
      const searchInput = screen.getByPlaceholderText('Search apps...');
      fireEvent.change(searchInput, { target: { value: 'doom' } });

      const gamesButton = screen.getByRole('button', { name: /games/i });
      expect(gamesButton).toHaveAttribute('aria-expanded', 'true');

      // Close the panel
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Reopen the panel
      fireEvent.click(screen.getByLabelText('Launcher'));

      // All folders should be collapsed again
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('should not persist folder expansion between open/close cycles', () => {
      render(<Launcher />, { wrapper });

      // First open
      fireEvent.click(screen.getByLabelText('Launcher'));
      const searchInput = screen.getByPlaceholderText('Search apps...');
      fireEvent.change(searchInput, { target: { value: 'github' } });

      // Social Links should be expanded because it contains github
      const socialLinksButton = screen.getByRole('button', { name: /social/i });
      expect(socialLinksButton).toHaveAttribute('aria-expanded', 'true');

      // Close
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Second open
      fireEvent.click(screen.getByLabelText('Launcher'));
      const newSearchInput = screen.getByPlaceholderText('Search apps...') as HTMLInputElement;
      expect(newSearchInput.value).toBe('');

      // All folders should be collapsed
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });
});
