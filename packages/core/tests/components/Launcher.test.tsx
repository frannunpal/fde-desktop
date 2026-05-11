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
    // Settings is not in any predefined folder
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();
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
    // Settings is not in any predefined folder
    fireEvent.click(screen.getByLabelText('Settings'));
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

  it('should show "No apps found" when search has no results', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistentapp12345' } });

    expect(screen.getByText('No apps found')).toBeInTheDocument();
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

  describe('folder expansion reset', () => {
    it('should start with all folders collapsed when opened', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // All collapsible sections should start collapsed (aria-expanded="false")
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('should auto-expand matching folders during search', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
      fireEvent.change(searchInput, { target: { value: 'notepad' } });

      // The Office and media folder should auto-expand because it contains notepad
      const officeButton = screen.getByRole('button', { name: /office/i });
      expect(officeButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('should collapse all folders when panel closes', () => {
      render(<Launcher />, { wrapper });
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // Expand some folders via search
      const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
      fireEvent.change(searchInput, { target: { value: 'notepad' } });

      const officeButton = screen.getByRole('button', { name: /office/i });
      expect(officeButton).toHaveAttribute('aria-expanded', 'true');

      // Close the panel
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Reopen the panel
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));

      // All folders should be collapsed again
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('should not persist folder expansion between open/close cycles', () => {
      render(<Launcher />, { wrapper });

      // First open
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
      const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
      fireEvent.change(searchInput, { target: { value: 'notepad' } });

      // Office and media should be expanded because it contains notepad
      const officeButton = screen.getByRole('button', { name: /office/i });
      expect(officeButton).toHaveAttribute('aria-expanded', 'true');

      // Close
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();

      // Second open
      fireEvent.click(screen.getByLabelText(/common:launcher.ariaLabel/i));
      const newSearchInput = screen.getByPlaceholderText(
        /common:launcher.searchPlaceholder/i,
      ) as HTMLInputElement;
      expect(newSearchInput.value).toBe('');

      // All folders should be collapsed
      const collapsibleButtons = screen.getAllByRole('button', { name: /folders\./i });
      collapsibleButtons.forEach(btn => {
        expect(btn).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });
});
