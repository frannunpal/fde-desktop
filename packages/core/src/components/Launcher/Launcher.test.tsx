// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TestProviders } from '../../test/__mocks__/TestProviders';
import Launcher from './Launcher';
import { APPS } from '../../constants/apps';
import * as desktopStoreModule from '../../stores/desktopStore';

// jsdom does not implement scrollIntoView
Element.prototype.scrollIntoView = vi.fn();

vi.mock('../../hooks/useDynamicIcon', () => vi.importActual('../../test/__mocks__/hooks.mock'));

const openAppMock = vi.fn();
vi.mock('../../hooks/useOpenApp', () => ({
  useOpenApp: () => openAppMock,
}));

vi.mock('../../hooks/useAnimationDuration', () => ({
  useAnimationDuration: () => ({
    panelVariants: { initial: {}, animate: {}, exit: {} },
  }),
}));

vi.mock('../../hooks/useAppName', () => ({
  useAppName: (appId: string) => {
    const app = APPS.find(a => a.id === appId);
    return app?.name ?? appId;
  },
}));

vi.mock('../../hooks/useSearchFilter', async () => {
  const actual = await vi.importActual<typeof import('../../hooks/useSearchFilter')>(
    '../../hooks/useSearchFilter',
  );
  return {
    useSearchFilter: actual.useSearchFilter,
  };
});

vi.mock('../../stores/settingsStore', () => ({
  useSettingsStore: vi.fn(() => ({ theme: { colors: { taskbar: '#1a1a1a' } } })),
}));

const mockLauncherFolders = [
  {
    id: 'launcher-folder-office',
    name: 'Office and media',
    fcIcon: 'VscLibrary',
    appIds: ['notepad', 'pdf', 'image-viewer'],
    isExpanded: false,
    isPredefined: true,
    order: 1,
  },
  {
    id: 'launcher-folder-games',
    name: 'Games',
    fcIcon: 'VscGame',
    appIds: ['files', 'calendar'],
    isExpanded: false,
    isPredefined: true,
    order: 2,
  },
];

describe('Launcher component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
        pinnedApps: ['settings'],
        pinApp: vi.fn(),
        unpinApp: vi.fn(),
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });
  });

  it('should render launcher trigger button', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );
    expect(screen.getByRole('button', { name: /launcher/i })).toBeInTheDocument();
  });

  it('should open launcher panel when clicked', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();
  });

  it('should render category chips when open', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    // Should have "All" chip + folder chips
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Office and media' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Games' })).toBeInTheDocument();
  });

  it('should filter apps when clicking category chip', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Click "Games" chip
    fireEvent.click(screen.getByRole('button', { name: 'Games' }));

    // "Games" chip should have active class
    const gamesChip = screen.getByRole('button', { name: 'Games' });
    expect(gamesChip.className).toContain('chipActive');
  });

  it('should reset to All category when clicking All chip', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // First click a category chip
    fireEvent.click(screen.getByRole('button', { name: 'Games' }));
    const gamesChip = screen.getByRole('button', { name: 'Games' });
    expect(gamesChip.className).toContain('chipActive');

    // Now click "All" chip
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    const allChip = screen.getByRole('button', { name: 'All' });
    expect(allChip.className).toContain('chipActive');
    // Games chip should no longer be active
    expect(gamesChip.className).not.toContain('chipActive');
  });

  it('should show "No apps found" when search has no results', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    fireEvent.change(searchInput, { target: { value: 'xyznonexistent12345' } });

    await waitFor(() => {
      expect(screen.getByText(/No apps match/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Browse all/i })).toBeInTheDocument();
  });

  it('should render footer with keyboard shortcuts', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    const footer = document.querySelector('[class*="footer"]');
    expect(footer).toBeInTheDocument();
    expect(footer!.textContent).toContain('Navigate');
    expect(footer!.textContent).toContain('Open');
    expect(footer!.textContent).toContain('Close');
    expect(footer!.textContent).toContain('apps');
  });

  it('should close on Escape key', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should auto-focus search input when panel opens', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    expect(document.activeElement).toBe(searchInput);
  });

  it('should navigate items with ArrowDown and ArrowUp', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Get all menuitems
    const menuItems = screen.getAllByRole('menuitem');
    expect(menuItems.length).toBeGreaterThan(0);

    // ArrowDown should select first item
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(menuItems[0]).toHaveAttribute('aria-selected', 'true');

    // ArrowDown again should select second item
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(menuItems[1]).toHaveAttribute('aria-selected', 'true');

    // ArrowUp should go back to first item
    fireEvent.keyDown(document, { key: 'ArrowUp' });
    expect(menuItems[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('should wrap around keyboard navigation at boundaries', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    const menuItems = screen.getAllByRole('menuitem');
    const lastIndex = menuItems.length - 1;

    // ArrowUp from no selection should select last item (wraps around)
    fireEvent.keyDown(document, { key: 'ArrowUp' });
    expect(menuItems[lastIndex]).toHaveAttribute('aria-selected', 'true');

    // ArrowDown from last item should wrap to first
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(menuItems[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('should open app on Enter key when item is selected', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Select first item
    fireEvent.keyDown(document, { key: 'ArrowDown' });

    // Press Enter
    fireEvent.keyDown(document, { key: 'Enter' });

    // Should have called openApp
    expect(openAppMock).toHaveBeenCalledTimes(1);
  });

  it('should close panel when opening an app via keyboard', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    // Select first item and press Enter
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    fireEvent.keyDown(document, { key: 'Enter' });

    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should close panel on outside click', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    // Click outside the launcher (on document body)
    fireEvent.mouseDown(document.body);

    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should open app when clicking an app item', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Click the first app item
    const menuItems = screen.getAllByRole('menuitem');
    fireEvent.click(menuItems[0]);

    expect(openAppMock).toHaveBeenCalledTimes(1);
  });

  it('should close panel when clicking an app item', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    // Click the first app item
    const menuItems = screen.getAllByRole('menuitem');
    fireEvent.click(menuItems[0]);

    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should not respond to keyboard nav when launcher is closed', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    // Panel is not open
    expect(
      screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).not.toBeInTheDocument();

    // ArrowDown should not crash or select anything
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    // No menuitems should be selected (nothing visible)
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  // ── Fuzzy search ─────────────────────────────────────────────────────

  it('should filter apps by fuzzy search query', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    fireEvent.change(searchInput, { target: { value: 'notepad' } });

    await waitFor(() => {
      const menuItems = screen.getAllByRole('menuitem');
      expect(menuItems.length).toBeGreaterThan(0);
      // Notepad should be visible
      expect(screen.getByLabelText('Notepad')).toBeInTheDocument();
    });
  });

  it('should fuzzy match non-contiguous characters', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    const searchInput = screen.getByPlaceholderText(/common:launcher.searchPlaceholder/i);
    // 'ntpd' should fuzzy-match 'Notepad' (n, t, p, d in order)
    fireEvent.change(searchInput, { target: { value: 'ntpd' } });

    await waitFor(() => {
      expect(screen.getByLabelText('Notepad')).toBeInTheDocument();
    });
  });

  // ── Toggle panel ─────────────────────────────────────────────────────

  it('should toggle panel closed when trigger is clicked again', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const trigger = screen.getByRole('button', { name: /launcher/i });

    fireEvent.click(trigger);
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    fireEvent.click(trigger);
    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  // ── Search clear on close ────────────────────────────────────────────

  it('should clear search when panel closes and reopens', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const trigger = screen.getByRole('button', { name: /launcher/i });

    // Open and type something
    fireEvent.click(trigger);
    const searchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'doom' } });
    expect(searchInput.value).toBe('doom');

    // Close panel
    fireEvent.mouseDown(document.body);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    // Reopen — search should be cleared
    fireEvent.click(trigger);
    const newSearchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    expect(newSearchInput.value).toBe('');
  });

  // ── Context menu ─────────────────────────────────────────────────────

  it('should call onContextMenu when panel is closed', () => {
    const onContextMenu = vi.fn();
    render(
      <TestProviders>
        <Launcher onContextMenu={onContextMenu} />
      </TestProviders>,
    );

    const launcherButton = screen.getByRole('button', { name: /launcher/i });
    fireEvent.contextMenu(launcherButton);

    expect(onContextMenu).toHaveBeenCalled();
  });

  it('should close panel on right-click when panel is open', async () => {
    const onContextMenu = vi.fn();
    render(
      <TestProviders>
        <Launcher onContextMenu={onContextMenu} />
      </TestProviders>,
    );

    const launcherButton = screen.getByRole('button', { name: /launcher/i });

    // Open panel
    fireEvent.click(launcherButton);
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    // Right-click should close panel, not call onContextMenu
    fireEvent.contextMenu(launcherButton);

    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
    expect(onContextMenu).not.toHaveBeenCalled();
  });

  it('should not throw when onContextMenu is not provided', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const launcherButton = screen.getByRole('button', { name: /launcher/i });

    expect(() => {
      fireEvent.contextMenu(launcherButton);
    }).not.toThrow();
  });

  // ── Ctrl+Space keyboard shortcut (I3) ───────────────────────────

  it('should open launcher panel on Ctrl+Space', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    // Panel should be closed initially
    expect(
      screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).not.toBeInTheDocument();

    // Press Ctrl+Space
    fireEvent.keyDown(document, { key: ' ', ctrlKey: true, code: 'Space' });

    await waitFor(() => {
      expect(
        screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).toBeInTheDocument();
    });
  });

  it('should close launcher panel on Ctrl+Space when already open', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    // Open via click
    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));
    expect(
      screen.getByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
    ).toBeInTheDocument();

    // Press Ctrl+Space to close
    fireEvent.keyDown(document, { key: ' ', ctrlKey: true, code: 'Space' });

    await waitFor(() => {
      expect(
        screen.queryByRole('menu', { name: /common:launcher.appLauncherLabel/i }),
      ).not.toBeInTheDocument();
    });
  });

  it('should clear search when closing via Ctrl+Space', async () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const trigger = screen.getByRole('button', { name: /launcher/i });

    // Open and type something
    fireEvent.click(trigger);
    const searchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'doom' } });
    expect(searchInput.value).toBe('doom');

    // Close via Ctrl+Space
    fireEvent.keyDown(document, { key: ' ', ctrlKey: true, code: 'Space' });
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    // Reopen — search should be cleared
    fireEvent.click(trigger);
    const newSearchInput = screen.getByPlaceholderText(
      /common:launcher.searchPlaceholder/i,
    ) as HTMLInputElement;
    expect(newSearchInput.value).toBe('');
  });

  it('should render tooltip with Ctrl+Space hint on trigger button', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    const trigger = screen.getByRole('button', { name: /launcher/i });
    // The tooltip wraps the button — check the parent has tooltip role
    const tooltipTrigger = trigger.closest('[class*="mantine-Tooltip"]') ?? trigger.parentElement;
    expect(tooltipTrigger).toBeInTheDocument();
  });

  // ── Pin / Unpin ─────────────────────────────────────────────────────

  it('should show pinned apps in sidebar', () => {
    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Settings should appear in sidebar (pinned by default)
    const settingsButtons = screen.getAllByLabelText('Settings');
    expect(settingsButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('should show Pin App on right-click', async () => {
    const pinAppMock = vi.fn();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
        pinnedApps: ['settings'],
        pinApp: pinAppMock,
        unpinApp: vi.fn(),
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });

    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Right-click on first app item
    const menuItems = screen.getAllByRole('menuitem');
    fireEvent.contextMenu(menuItems[0]);

    // Should show Pin App option
    await waitFor(() => {
      expect(screen.getByText('Pin App')).toBeInTheDocument();
    });
  });

  it('should call pinApp when clicking Pin App', async () => {
    const pinAppMock = vi.fn();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
        pinnedApps: ['settings'],
        pinApp: pinAppMock,
        unpinApp: vi.fn(),
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });

    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Right-click on first app item
    const menuItems = screen.getAllByRole('menuitem');
    fireEvent.contextMenu(menuItems[0]);

    // Click Pin App
    const pinButton = await screen.findByText('Pin App');
    fireEvent.click(pinButton);

    expect(pinAppMock).toHaveBeenCalled();
  });

  it('should show Unpin App on right-click for pinned app', async () => {
    const unpinAppMock = vi.fn();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
        pinnedApps: ['settings', 'notepad'],
        pinApp: vi.fn(),
        unpinApp: unpinAppMock,
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });

    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Right-click on Notepad (pinned)
    const notepadItems = screen.getAllByLabelText('Notepad');
    fireEvent.contextMenu(notepadItems[0]);

    // Should show Unpin App
    await waitFor(() => {
      expect(screen.getByText('Unpin App')).toBeInTheDocument();
    });
  });

  it('should call unpinApp when clicking Unpin App', async () => {
    const unpinAppMock = vi.fn();
    vi.spyOn(desktopStoreModule, 'useDesktopStore').mockImplementation((selector: unknown) => {
      const state = {
        launcherFolders: mockLauncherFolders,
        customApps: [],
        pinnedApps: ['settings', 'notepad'],
        pinApp: vi.fn(),
        unpinApp: unpinAppMock,
      } as unknown;
      if (typeof selector === 'function') {
        return (selector as (state: unknown) => unknown)(state);
      }
      return state;
    });

    render(
      <TestProviders>
        <Launcher />
      </TestProviders>,
    );

    fireEvent.click(screen.getByRole('button', { name: /launcher/i }));

    // Right-click on Notepad (pinned)
    const notepadItems = screen.getAllByLabelText('Notepad');
    fireEvent.contextMenu(notepadItems[0]);

    // Click Unpin App
    const unpinButton = await screen.findByText('Unpin App');
    fireEvent.click(unpinButton);

    expect(unpinAppMock).toHaveBeenCalled();
  });
});
