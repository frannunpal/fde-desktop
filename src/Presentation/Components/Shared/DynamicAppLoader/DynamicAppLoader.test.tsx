// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor, act } from '@testing-library/react';
import { render } from '@testing-library/react';
import { DynamicAppLoader } from './DynamicAppLoader';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';
import * as dynamicApps from '@shared/Constants/dynamicApps';

vi.mock('@shared/Constants/dynamicApps', () => ({
  fetchAppManifest: vi.fn(),
  clearManifestCache: vi.fn(),
}));

vi.mock('@shared/Hooks/useDynamicAppHMR', () => ({
  useDynamicAppHMR: vi.fn(),
}));

describe('DynamicAppLoader', () => {
  const defaultProps = {
    appId: 'test-app',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show loading screen initially', () => {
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

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} /> }));

    await waitFor(() => {
      expect(screen.getByText(/Network error/)).toBeInTheDocument();
    });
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

    render(renderWithMantine({ children: <DynamicAppLoader {...defaultProps} windowIcon="🎮" /> }));

    expect(screen.getByText('🎮')).toBeInTheDocument();
  });
});
