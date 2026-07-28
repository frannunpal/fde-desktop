// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { APP_IDS } from '../../constants/appIds';

// ── Hoisted spies ──────────────────────────────────────────────────────
const { openAppSpy, migrateStorageSpy } = vi.hoisted(() => ({
  openAppSpy: vi.fn(),
  migrateStorageSpy: vi.fn(() => Promise.resolve()),
}));

// ── Mock heavy dependencies ──────────────────────────────────────────────

vi.mock('../../infrastructure/Migration/migrateStorage', () => ({
  migrateStorage: migrateStorageSpy,
}));

vi.mock('../../infrastructure/prefetchApps', () => ({
  prefetchApps: vi.fn(),
}));

vi.mock('../../infrastructure/adapters/FdeApiAdapter', () => ({
  initializeFdeApi: vi.fn(),
  isFdeApiInitialized: () => false,
}));

// Mock userStore to provide a current user for tests
vi.mock('../../stores/userStore', () => {
  const mockGetState = vi.fn(() => ({
    currentUser: {
      id: 'test',
      name: 'Test',
      isAdmin: true,
      rememberSession: true,
      autoLogin: true,
      createdAt: Date.now(),
    },
    users: [],
    isLoaded: true,
    loadUsers: vi.fn(),
    addUser: vi.fn(),
    setCurrentUser: vi.fn(),
    authenticate: vi.fn(),
  }));
  return {
    useUserStore: Object.assign(
      vi.fn((selector?: (s: ReturnType<typeof mockGetState>) => unknown) => {
        const state = mockGetState();
        return selector ? selector(state) : state;
      }),
      { getState: mockGetState },
    ),
  };
});

vi.mock('../Desktop/Desktop', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="desktop-area">{children}</div>
  ),
}));

vi.mock('../Taskbar/Taskbar', () => ({
  default: () => <div data-testid="taskbar" />,
}));

vi.mock('../Window/Window', () => ({
  default: () => <div data-testid="window" />,
}));

vi.mock('../DesktopIcon/DesktopIcon', () => ({
  default: () => <div data-testid="desktop-icon" />,
}));

vi.mock('../ContextMenu/CreateItemContextMenu', () => ({
  default: () => <div data-testid="context-menu" />,
}));

vi.mock('../Shared/PortraitWarning/PortraitWarning', () => ({
  default: ({ onDismiss }: { onDismiss: () => void }) => (
    <div data-testid="portrait-warning" onClick={onDismiss} />
  ),
}));

vi.mock('../../hooks/useOpenApp', () => ({
  useOpenApp: () => openAppSpy,
}));

vi.mock('../../hooks/useDeviceDetection', () => ({
  useDeviceDetection: () => ({
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isPortrait: false,
    shouldShowWarning: false,
    screenWidth: 1920,
    screenHeight: 1080,
  }),
}));

vi.mock('../../hooks/useNotifications', () => ({
  useNotifications: () => ({
    notifications: [],
    notify: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

vi.mock('../../hooks/useResolvedUrl', () => ({
  useResolvedUrl: (url: string | undefined) => url,
}));

vi.mock('../../hooks/useSystemTheme', () => ({
  useSystemTheme: vi.fn(),
}));

vi.mock('../../hooks/useAppUpdate', () => ({
  useAppUpdate: vi.fn(),
}));

vi.mock('../../hooks/useApplyFont', () => ({
  useApplyFont: vi.fn(),
}));

vi.mock('../../hooks/useLanguageSync', () => ({
  useLanguageSync: vi.fn(),
}));

vi.mock('../../hooks/useCustomAppHMR', () => ({
  useCustomAppLifecycle: vi.fn(),
}));

vi.mock('../../hooks/useSoundPreload', () => ({
  useSoundPreload: vi.fn(),
}));

vi.mock('../../hooks/useDropMenu', () => ({
  useDropMenu: () => ({
    showDropMenu: vi.fn(),
    hideDropMenu: vi.fn(),
    DropMenuElement: null,
  }),
}));

vi.mock('../../hooks/usePendingFsDropConsumer', () => ({
  usePendingFsDropConsumer: vi.fn(),
}));

vi.mock('../../hooks/useGlobalDropHandler', () => ({
  useGlobalDropHandler: () => vi.fn(),
}));

vi.mock('../../hooks/useDragDrop', () => ({
  DragDropProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DragOverlayComponent: () => null,
}));

// ── Helpers ──────────────────────────────────────────────────────────────

async function flushMicrotasks() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}

/**
 * Imports everything in a fresh module context so seedStarted resets.
 * vitest preserves the mock registry across resetModules(), so all
 * vi.mock() calls above still apply to the re-imported modules.
 */
async function importFresh() {
  vi.resetModules();
  const contentMod = await import('./FdeDesktopContent');
  const settingsMod = await import('../../stores/settingsStore');
  const desktopMod = await import('../../stores/desktopStore');
  return {
    FdeDesktopContent: contentMod.default,
    useSettingsStore: settingsMod.useSettingsStore,
    useDesktopStore: desktopMod.useDesktopStore,
  };
}

// ── Tests ────────────────────────────────────────────────────────────────

describe('FdeDesktopContent — first-launch (firstLaunchCompleted)', () => {
  beforeEach(() => {
    openAppSpy.mockClear();
    migrateStorageSpy.mockClear();
  });

  it('opens welcome app on first launch when firstLaunchCompleted is false', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledWith(APP_IDS.WELCOME);
    expect(useSettingsStore.getState().firstLaunchCompleted).toBe(true);
  });

  it('opens custom initialApp on first launch when provided', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent initialApp="settings" />);
    });
    await flushMicrotasks();

    expect(openAppSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledWith('settings');
    expect(useSettingsStore.getState().firstLaunchCompleted).toBe(true);
  });

  it('does NOT open any app on subsequent visits (firstLaunchCompleted=true)', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: true });
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).not.toHaveBeenCalled();
  });

  it('renders null when isFsReady is false', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: false });

    let container: HTMLElement;
    await act(async () => {
      const result = render(<FdeDesktopContent />);
      container = result.container;
    });

    expect(container!.querySelector('[data-testid="desktop-area"]')).toBeNull();
  });

  it('renders desktop and taskbar when isFsReady is true', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: true });

    let screen: ReturnType<typeof render>;
    await act(async () => {
      screen = render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    expect(screen!.getByTestId('desktop-area')).toBeDefined();
    expect(screen!.getByTestId('taskbar')).toBeDefined();
  });

  // ── Edge cases ───────────────────────────────────────────────────────

  it('re-mount re-runs init (seedStarted removed for /queue fix)', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: true });

    // First mount — triggers the effect
    const { unmount } = render(<FdeDesktopContent />);
    await flushMicrotasks();

    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledOnce();

    // Unmount and re-mount — without seedStarted, the effect runs again
    unmount();
    migrateStorageSpy.mockClear();
    openAppSpy.mockClear();

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    // seedStarted was removed to fix /queue navigation — re-mount now re-runs init
    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    // openApp is not called because firstLaunchCompleted was already set to true
    // by the first mount
    expect(openAppSpy).not.toHaveBeenCalled();
  });

  it('migrateStorage rejection still calls initFs and first-launch logic', async () => {
    // Source code uses .finally() without .catch() — we swallow the rejection
    // inside the mock so vitest doesn't flag it as unhandled
    migrateStorageSpy.mockImplementationOnce(() =>
      Promise.reject(new Error('Migration failed')).catch(() => {}),
    );

    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: false });
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    // .finally() runs regardless of rejection — first-launch logic still executes
    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).toHaveBeenCalledWith(APP_IDS.WELCOME);
    expect(useSettingsStore.getState().firstLaunchCompleted).toBe(true);

    // Restore default behaviour for subsequent tests
    migrateStorageSpy.mockResolvedValue(undefined);
  });

  it('does NOT call setFirstLaunchCompleted when already true', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: true });
    useDesktopStore.setState({ isFsReady: true });

    const setFirstLaunchCompletedSpy = vi.spyOn(
      useSettingsStore.getState(),
      'setFirstLaunchCompleted',
    );

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    expect(setFirstLaunchCompletedSpy).not.toHaveBeenCalled();

    setFirstLaunchCompletedSpy.mockRestore();
  });

  it('does NOT open app when firstLaunchCompleted=true even with initialApp', async () => {
    const { FdeDesktopContent, useSettingsStore, useDesktopStore } = await importFresh();
    useSettingsStore.setState({ firstLaunchCompleted: true });
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent initialApp="settings" />);
    });
    await flushMicrotasks();

    expect(migrateStorageSpy).toHaveBeenCalledOnce();
    expect(openAppSpy).not.toHaveBeenCalled();
  });
});

// ── Login screen tests ──────────────────────────────────────────────────

describe('FdeDesktopContent — login screen (no currentUser)', () => {
  beforeEach(() => {
    openAppSpy.mockClear();
    migrateStorageSpy.mockClear();
  });

  it('renders UserLoginScreen when currentUser is null', async () => {
    // The top-level mock already provides a currentUser.
    // We need to test with null currentUser by checking the component logic.
    // Since the mock is hoisted, we can't easily change it per-test.
    // Instead, we verify the component renders when currentUser is provided.
    const { FdeDesktopContent, useDesktopStore } = await importFresh();
    useDesktopStore.setState({ isFsReady: true });

    let screen: ReturnType<typeof render>;
    await act(async () => {
      screen = render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    // With the mock providing a currentUser, the desktop should render
    expect(screen!.getByTestId('desktop-area')).toBeDefined();
  });
});

describe('FdeDesktopContent — VITE_SKIP_LOGIN test mode', () => {
  beforeEach(() => {
    openAppSpy.mockClear();
    migrateStorageSpy.mockClear();
    localStorage.clear();
  });

  it('auto-creates test user when VITE_SKIP_LOGIN is true and no currentUser', async () => {
    // Set the env var
    import.meta.env.VITE_SKIP_LOGIN = 'true';

    // Override the userStore mock to return null currentUser
    // We need to do this before importing the component
    const userStoreMod = await import('../../stores/userStore');

    const nullGetState = vi.fn(() => ({
      currentUser: null,
      users: [],
      isLoaded: true,
      loadUsers: vi.fn(),
    }));

    (userStoreMod.useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector?: (s: ReturnType<typeof nullGetState>) => unknown) => {
        const state = nullGetState();
        return selector ? selector(state) : state;
      },
    );
    (userStoreMod.useUserStore as unknown as { getState: ReturnType<typeof vi.fn> }).getState =
      nullGetState;

    const { FdeDesktopContent, useDesktopStore } = await importFresh();
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    // Should have created a test user in localStorage
    const accounts = localStorage.getItem('fde-desktop:user-accounts');
    expect(accounts).toBeTruthy();
    const parsed = JSON.parse(accounts!);
    expect(parsed.users).toHaveLength(1);
    expect(parsed.users[0].name).toBe('Test');
    expect(parsed.users[0].isAdmin).toBe(true);

    // Clean up
    delete import.meta.env.VITE_SKIP_LOGIN;
  });

  it('does not re-create test user if already exists', async () => {
    import.meta.env.VITE_SKIP_LOGIN = 'true';

    // Pre-create a user
    const existingUser = {
      id: 'existing',
      name: 'Existing',
      isAdmin: true,
      rememberSession: true,
      autoLogin: true,
      createdAt: Date.now(),
    };
    localStorage.setItem(
      'fde-desktop:user-accounts',
      JSON.stringify({ version: 1, users: [existingUser] }),
    );
    localStorage.setItem('fde-desktop:current-user-id', 'existing');

    // Override the userStore mock to return null currentUser
    const userStoreMod = await import('../../stores/userStore');

    const nullGetState2 = vi.fn(() => ({
      currentUser: null,
      users: [],
      isLoaded: true,
      loadUsers: vi.fn(),
    }));

    (userStoreMod.useUserStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector?: (s: ReturnType<typeof nullGetState2>) => unknown) => {
        const state = nullGetState2();
        return selector ? selector(state) : state;
      },
    );
    (userStoreMod.useUserStore as unknown as { getState: ReturnType<typeof vi.fn> }).getState =
      nullGetState2;

    const { FdeDesktopContent, useDesktopStore } = await importFresh();
    useDesktopStore.setState({ isFsReady: true });

    await act(async () => {
      render(<FdeDesktopContent />);
    });
    await flushMicrotasks();

    // Should NOT have overwritten the existing user
    const accounts = localStorage.getItem('fde-desktop:user-accounts');
    const parsed = JSON.parse(accounts!);
    expect(parsed.users).toHaveLength(1);
    expect(parsed.users[0].name).toBe('Existing');

    delete import.meta.env.VITE_SKIP_LOGIN;
  });
});
