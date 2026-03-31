// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { render } from '@testing-library/react';
import { CustomAppLoader } from './CustomAppLoader';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';
import * as customApps from '@shared/Constants/customApps';
import * as getRuntime from '@shared/Utils/getRuntime';
import * as waitForContainerModule from '@shared/Utils/waitForContainer';
import type { CustomAppState } from '@/Shared/Interfaces/ICustomAppStore';

vi.mock('@shared/Constants/customApps', () => ({
  fetchAppManifest: vi.fn(),
  clearManifestCache: vi.fn(),
}));

vi.mock('@shared/Utils/getRuntime', () => ({
  isDocker: vi.fn(),
}));

vi.mock('@shared/Utils/waitForContainer', () => ({
  waitForContainer: vi.fn(),
}));

vi.mock('@shared/Hooks/useCustomAppHMR', () => ({
  useCustomAppHMR: vi.fn(),
}));

vi.mock('@/Presentation/Hooks/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    notifications: [],
    notify: vi.fn(),
    dismiss: vi.fn(),
  })),
}));

const createMockStoreState = (): CustomAppState => ({
  mountedApps: {},
  registeredApps: {},
  hmrConnected: false,
  hmrError: null,
  devServerOffline: false,
  hmrRetryCount: 0,
  setAppLoading: vi.fn(),
  setAppLoaded: vi.fn(),
  setAppReady: vi.fn(),
  setAppError: vi.fn(),
  clearApp: vi.fn(),
  registerApp: vi.fn(),
  unregisterApp: vi.fn(),
  setHmrConnected: vi.fn(),
  setHmrError: vi.fn(),
  setDevServerOffline: vi.fn(),
  incrementHmrRetry: vi.fn(),
  resetHmrRetry: vi.fn(),
});

vi.mock('@/Presentation/Store/customAppStore', () => ({
  useCustomAppStore: vi.fn((selector?: (state: CustomAppState) => unknown) => {
    const state = createMockStoreState();
    return selector ? selector(state) : state;
  }),
}));

describe('CustomAppLoader', () => {
  const defaultProps = {
    appId: 'test-app',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getRuntime.isDocker).mockReturnValue(true);
    // Reject container wait by default so the dynamic import is never reached
    // (jsdom cannot resolve /dist-apps/... URLs and would crash the worker)
    vi.mocked(waitForContainerModule.waitForContainer).mockRejectedValue(
      new Error('Container not found'),
    );
    vi.mocked(customApps.fetchAppManifest).mockResolvedValue({
      version: '1.0.0',
      generated: '2024-01-01T00:00:00Z',
      apps: [
        {
          id: 'test-app',
          name: 'Test App',
          version: '1.0.0',
          icon: '📦',
          entry: 'test-app/index.js',
          window: {},
        },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show loading screen initially', () => {
    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    expect(screen.getByText('test-app')).toBeInTheDocument();
  });

  it('should fetch manifest on mount', async () => {
    vi.mocked(customApps.fetchAppManifest).mockResolvedValue({
      version: '1.0.0',
      generated: '2024-01-01T00:00:00Z',
      apps: [
        {
          id: 'test-app',
          name: 'Test App',
          version: '1.0.0',
          icon: '📦',
          entry: 'test-app/index.js',
          window: {},
        },
      ],
    });

    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(customApps.fetchAppManifest).toHaveBeenCalled();
    });
  });

  it('should show error when manifest fetch fails', async () => {
    vi.mocked(customApps.fetchAppManifest).mockRejectedValue(new Error('Network error'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(screen.getByText(/Network error/)).toBeInTheDocument();
    });

    consoleSpy.mockRestore();
  });

  it('should show error when app not found in manifest', async () => {
    vi.mocked(customApps.fetchAppManifest).mockResolvedValue({
      version: '1.0.0',
      generated: '2024-01-01T00:00:00Z',
      apps: [],
    });

    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(screen.getByText(/not found in manifest/)).toBeInTheDocument();
    });
  });

  it('should display custom window icon', () => {
    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} windowIcon="🎮" /> }));

    expect(screen.getByText('🎮')).toBeInTheDocument();
  });

  it('should render CustomAppNotSupported when not in Docker', () => {
    vi.mocked(getRuntime.isDocker).mockReturnValue(false);

    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    expect(screen.getByText('Custom Apps Not Available')).toBeInTheDocument();
  });

  it('should render CustomAppOffline when server offline and app not loaded', async () => {
    vi.mocked(getRuntime.isDocker).mockReturnValue(true);
    vi.mocked(waitForContainerModule.waitForContainer).mockRejectedValue(new Error('Timeout'));

    const { useCustomAppStore } = await import('@/Presentation/Store/customAppStore');
    vi.mocked(useCustomAppStore).mockImplementation(
      (selector?: (state: CustomAppState) => unknown) => {
        const state = { ...createMockStoreState(), devServerOffline: true };
        return selector ? selector(state) : state;
      },
    );

    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    expect(screen.getByText('Development Server Offline')).toBeInTheDocument();
  });

  it('should wait for container before loading script', async () => {
    render(renderWithMantine({ children: <CustomAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(waitForContainerModule.waitForContainer).toHaveBeenCalledWith(
        'app-container-test-app',
        5000,
      );
    });
  });
});
