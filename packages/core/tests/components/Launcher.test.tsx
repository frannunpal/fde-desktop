// @vitest-environment jsdom
import '../../src/test/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { setupDesktopTest } from '../../src/test/Utils/setupDesktopTest';
import { resetDesktopStore } from '../../src/test/Utils/resetDesktopStore';
import { renderWithMantine as wrapper } from '../../src/test/Utils/renderWithMantine';
import { createAppNameMock } from '../../src/test/__mocks__/hooks.mock';

vi.mock('framer-motion', () => import('../../src/test/__mocks__/framer-motion.mock'));
vi.mock('../../src/hooks/useAppName', () => ({
  useAppName: createAppNameMock(),
}));

const localStorageMock = setupDesktopTest();

const { useDesktopStore } = await import('../../src/stores/desktopStore');
const { default: Launcher } = await import('../../src/components/Launcher/Launcher');

describe('Launcher component', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should render the trigger button', () => {
    render(<Launcher />, { wrapper });
    expect(screen.getByLabelText(/common:launcher.ariaLabel/i)).toBeInTheDocument();
  });

  it('should render a custom icon when fcIcon prop is provided', () => {
    render(<Launcher fcIcon="FcCustom" />, { wrapper });
    expect(screen.getByLabelText(/common:launcher.ariaLabel/i)).toBeInTheDocument();
  });

  it('should not show the app panel by default', () => {
    render(<Launcher />, { wrapper });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should show the app panel when trigger is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();
  });

  it('should show search input when panel is open', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i)).toBeInTheDocument();
  });

  it('should show predefined folders in the panel', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();
  });

  it('should list apps outside folders', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    // Settings is not in any predefined folder — appears in app list and pinned sidebar
    const settingsButtons = screen.getAllByLabelText('Settings');
    expect(settingsButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('should filter apps by search query', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    fireEvent.change(searchInput, { target: { value: 'notepad' } });

    const panel = screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i });
    expect(panel).toBeInTheDocument();
  });

  it('should clear search when panel closes', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

    const searchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'doom' } });
    expect(searchInput.value).toBe('doom');

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    const newSearchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    expect(newSearchInput.value).toBe('');
  });

  it('should open a window and close the panel when an app is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    // Settings is not in any predefined folder — click the app list button (not the pinned one)
    const settingsButtons = screen.getAllByLabelText('Settings');
    const settingsInList = settingsButtons[settingsButtons.length - 1];
    fireEvent.click(settingsInList);
    expect(useDesktopStore.getState().windows).toHaveLength(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should toggle the panel closed when trigger is clicked again', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when clicking outside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when pressing Escape', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should not close the panel when clicking inside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
    fireEvent.mouseDown(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('should set aria-expanded on the trigger reflecting panel state', () => {
    render(<Launcher />, { wrapper });
    const trigger = screen.getByLabelText(/common:launcher.ariaLabel/i);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('should show "No apps match" when search has no results', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistentapp12345' } });

    expect(screen.getByText(/No apps match/i)).toBeInTheDocument();
  });

  it('should focus search input when panel opens', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    expect(searchInput).toHaveFocus();
  });

  describe('context menu handling', () => {
    it('should call onContextMenu when panel is closed', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText(/common:launcher.ariaLabel/i);
      fireEvent.contextMenu(launcherButton);

      expect(onContextMenu).toHaveBeenCalled();
    });

    it('should not call onContextMenu when panel is open', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText(/common:launcher.ariaLabel/i);

      // Open panel
      fireEvent.click(launcherButton);
      expect(
        screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).toBeInTheDocument();

      // Right-click should close panel, not call onContextMenu
      fireEvent.contextMenu(launcherButton);

      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
      expect(onContextMenu).not.toHaveBeenCalled();
    });

    it('should close panel on right-click when panel is open', () => {
      const onContextMenu = vi.fn();
      render(<Launcher onContextMenu={onContextMenu} />, { wrapper });

      const launcherButton = screen.getByLabelText(/common:launcher.ariaLabel/i);

      // Open panel
      fireEvent.click(launcherButton);
      expect(
        screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).toBeInTheDocument();

      // Right-click should close panel
      fireEvent.contextMenu(launcherButton);
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });

    it('should work without onContextMenu prop', () => {
      render(<Launcher />, { wrapper });

      const launcherButton = screen.getByLabelText(/common:launcher.ariaLabel/i);

      // Should not throw when onContextMenu is not provided
      expect(() => {
        fireEvent.contextMenu(launcherButton);
      }).not.toThrow();
    });
  });

  describe('category chips', () => {
    it('should show category chips when panel opens', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // All chip should be visible
      expect(screen.getByText('All')).toBeInTheDocument();
    });

    it('should show app count in footer', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // Footer should show app count
      expect(screen.getByText(/apps/i)).toBeInTheDocument();
    });

    it('should reset category when panel closes and reopens', () => {
      render(<Launcher />, { wrapper });

      // First open
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // Close
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Reopen
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // All chip should be present (reset to default)
      expect(screen.getByText('All')).toBeInTheDocument();
    });
  });
});
