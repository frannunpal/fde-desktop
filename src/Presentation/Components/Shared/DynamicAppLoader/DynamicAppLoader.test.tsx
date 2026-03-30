// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor, act } from '@testing-library/react';
import { render } from '@testing-library/react';
import { DynamicAppLoader } from './DynamicAppLoader';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';
import * as dynamicApps from '@shared/Constants/dynamicApps';
import * as getRuntime from '@shared/Utils/getRuntime';
import * as waitForContainerModule from '@shared/Utils/waitForContainer';
import type { DynamicAppState } from '@/Shared/Interfaces/IDynamicAppStore';

vi.mock('@shared/Constants/dynamicApps', () => ({
  fetchAppManifest: vi.fn(),
}));

vi.mock('@shared/Utils/getRuntime', () => ({
  isDocker: vi.fn(),
}));

vi.mock('@shared/Utils/waitForContainer', () => ({
  waitForContainer: vi.fn(),
}));

vi.mock('@shared/Hooks/useDynamicAppHMR', () => ({
  useDynamicAppHMR: vi.fn(),
}));

vi.mock('@/Presentation/Hooks/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    notifications: [],
    notify: vi.fn(),
    dismiss: vi.fn(),
  })),
}));

const createMockStoreState = (): DynamicAppState => ({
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

vi.mock('@/Presentation/Store/dynamicAppStore', () => ({
  useDynamicAppStore: vi.fn((selector?: (state: DynamicAppState) => unknown) => {
    const state = createMockStoreState();
    return selector ? selector(state) : state;
  }),
}));

describe('DynamicAppLoader', () => {
  const defaultProps = {
    appId: 'test-app',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getRuntime.isDocker).mockReturnValue(true);
    vi.mocked(waitForContainerModule.waitForContainer).mockResolvedValue(
      document.createElement('div'),
    );
    vi.mocked(dynamicApps.fetchAppManifest).mockResolvedValue({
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
    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    expect(screen.getByText('test-app')).toBeInTheDocument();
  });

  it('should fetch manifest on mount', async () => {
    vi.mocked(dynamicApps.fetchAppManifest).mockResolvedValue({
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

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    await act(async () => {
      await waitFor(() => {
        expect(dynamicApps.fetchAppManifest).toHaveBeenCalled();
      });
    });
  });

  it('should show error when manifest fetch fails', async () => {
    vi.mocked(dynamicApps.fetchAppManifest).mockRejectedValue(new Error('Network error'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(screen.getByText(/Network error/)).toBeInTheDocument();
    });

    consoleSpy.mockRestore();
  });

  it('should show error when app not found in manifest', async () => {
    vi.mocked(dynamicApps.fetchAppManifest).mockResolvedValue({
      version: '1.0.0',
      generated: '2024-01-01T00:00:00Z',
      apps: [],
    });

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(screen.getByText(/not found in manifest/)).toBeInTheDocument();
    });
  });

  it('should display custom window icon', () => {
    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} windowIcon="🎮" /> }));

    expect(screen.getByText('🎮')).toBeInTheDocument();
  });

  it('should render DynamicAppNotSupported when not in Docker', () => {
    vi.mocked(getRuntime.isDocker).mockReturnValue(false);

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    expect(screen.getByText('Dynamic Apps Not Available')).toBeInTheDocument();
  });

  it('should render DynamicAppOffline when server offline and app not loaded', async () => {
    vi.mocked(getRuntime.isDocker).mockReturnValue(true);
    vi.mocked(waitForContainerModule.waitForContainer).mockRejectedValue(new Error('Timeout'));

    const { useDynamicAppStore } = await import('@/Presentation/Store/dynamicAppStore');
    vi.mocked(useDynamicAppStore).mockImplementation(
      (selector?: (state: DynamicAppState) => unknown) => {
        const state = { ...createMockStoreState(), devServerOffline: true };
        return selector ? selector(state) : state;
      },
    );

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    expect(screen.getByText('Development Server Offline')).toBeInTheDocument();
  });

  it('should wait for container before loading script', async () => {
    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    await act(async () => {
      await waitFor(() => {
        expect(waitForContainerModule.waitForContainer).toHaveBeenCalledWith(
          'app-container-test-app',
          5000,
        );
      });
    });
  });
});
