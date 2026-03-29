// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { createMockWindowEntity } from '@/Shared/Testing/Utils/makeWindowEntity';

vi.mock('framer-motion', async () => await import('@/Shared/Testing/__mocks__/framer-motion.mock'));

// Mock getRuntime as docker for most tests (default: Docker mode)
vi.mock('@shared/Utils/getRuntime', () => ({
  getRuntime: vi.fn(() => 'docker'),
  isDocker: vi.fn(() => true),
  isElectron: vi.fn(() => false),
  isBrowser: vi.fn(() => false),
  isDev: vi.fn(() => false),
}));

const mockFetch = vi.fn();
global.fetch = mockFetch;

const { default: CodeServerApp } = await import('./CodeServerApp');

const renderCodeServerApp = (contentData: Record<string, unknown> = {}) => {
  const win = createMockWindowEntity({ contentData });
  const notifyReady = vi.fn((payload?: Record<string, unknown>) => {
    if (payload) win.contentData = { ...(win.contentData ?? {}), ...payload };
  });
  const { unmount } = render(<CodeServerApp window={win} notifyReady={notifyReady} />, { wrapper });
  return { win, notifyReady, unmount };
};

describe('CodeServerApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockClear();
  });

  describe('initial load', () => {
    it('should show loading state on mount', () => {
      mockFetch.mockImplementation(() => new Promise(() => {})); // Never resolves
      renderCodeServerApp();

      expect(screen.getByText('Starting VS Code...')).toBeInTheDocument();
    });

    it('should call /api/code-server/start on mount', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, url: 'http://localhost:9090' }),
      });

      renderCodeServerApp();

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/code-server/start', { method: 'POST' });
      });
    });

    it('should show iframe when code-server starts successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, url: 'http://localhost:9090' }),
      });

      renderCodeServerApp();

      await waitFor(() => {
        const iframe = screen.getByTitle('VS Code');
        expect(iframe).toBeInTheDocument();
        expect(iframe).toHaveAttribute('src', 'http://localhost:9090');
      });
    });

    it('should show error state when code-server fails to start', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: false, error: 'Port 9090 already in use' }),
      });

      renderCodeServerApp();

      await waitFor(() => {
        expect(screen.getByText('Failed to start VS Code')).toBeInTheDocument();
        expect(screen.getByText('Port 9090 already in use')).toBeInTheDocument();
      });
    });

    it('should show error state on fetch error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      renderCodeServerApp();

      await waitFor(() => {
        expect(screen.getByText('Failed to start VS Code')).toBeInTheDocument();
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });
  });

  describe('notifyReady', () => {
    it('should call notifyReady with initial status', async () => {
      mockFetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      const { notifyReady } = renderCodeServerApp();

      await waitFor(() => {
        expect(notifyReady).toHaveBeenCalled();
      });

      const lastCall = notifyReady.mock.calls[notifyReady.mock.calls.length - 1];
      expect(lastCall[0]).toHaveProperty('status', 'starting');
      expect(lastCall[0]).toHaveProperty('restart');
    });

    it('should update status when code-server starts', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, url: 'http://localhost:9090' }),
      });

      const { notifyReady } = renderCodeServerApp();

      await waitFor(() => {
        const lastCall = notifyReady.mock.calls[notifyReady.mock.calls.length - 1];
        expect(lastCall[0]).toHaveProperty('status', 'running');
      });
    });
  });

  describe('retry functionality', () => {
    it('should show retry button on error and allow restarting', async () => {
      const user = userEvent.setup();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: false, error: 'Failed to start' }),
      });

      renderCodeServerApp();

      await waitFor(() => {
        expect(screen.getByText('Failed to start VS Code')).toBeInTheDocument();
      });

      const retryButton = screen.getByRole('button', { name: /retry/i });
      expect(retryButton).toBeInTheDocument();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ success: true, url: 'http://localhost:9090' }),
      });

      await user.click(retryButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledTimes(2);
        expect(screen.getByTitle('VS Code')).toBeInTheDocument();
      });
    });
  });

  describe('cleanup', () => {
    it('should stop code-server on unmount', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, url: 'http://localhost:9090' }),
      });

      const { unmount } = renderCodeServerApp();

      await waitFor(() => {
        expect(screen.getByTitle('VS Code')).toBeInTheDocument();
      });

      unmount();

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith('/api/code-server/stop', { method: 'POST' });
      });
    });
  });

  describe('browser mode', () => {
    beforeEach(async () => {
      const { isDocker } = await import('@shared/Utils/getRuntime');
      vi.mocked(isDocker).mockReturnValue(false);
    });

    it('should show not-supported message when not in Docker', () => {
      renderCodeServerApp();

      expect(screen.getByTestId('code-server-not-supported')).toBeInTheDocument();
    });

    it('should not call /api/code-server/start when not in Docker', () => {
      renderCodeServerApp();

      expect(mockFetch).not.toHaveBeenCalled();
    });
  });
});
