import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAppUpdate, resetAppUpdateFlag } from './useAppUpdate';

// Store mock
const mockMergeSeed = vi.fn();
const mockMergeDesktopApps = vi.fn();
const mockReorderDesktopApps = vi.fn();
const mockFsManifest = vi.fn().mockResolvedValue(null);

vi.mock('../stores/desktopStore', () => ({
  useDesktopStore: (selector: unknown) => {
    if (typeof selector === 'function') {
      return selector({
        mergeSeed: mockMergeSeed,
        mergeDesktopApps: mockMergeDesktopApps,
        reorderDesktopApps: mockReorderDesktopApps,
      });
    }
    return {};
  },
  fetchFsManifest: () => mockFsManifest(),
}));

// Notifications mock
const mockNotify = vi.fn();
vi.mock('./useNotifications', () => ({
  useNotifications: () => ({ notify: mockNotify }),
}));

// Runtime mock
let mockIsDev = false;
vi.mock('../utils/getRuntime', () => ({
  isTauri: () => false,
  isDev: () => mockIsDev,
}));

// URL resolution mock
vi.mock('../utils/getBaseUrl', () => ({
  resolveUrl: (url: string) => url,
}));

// Version check mock
vi.mock('../utils/isNewerVersion', () => ({
  isNewerVersion: () => true,
}));

// GitHub release checker mock
vi.mock('../infrastructure/adapters/GitHubReleaseChecker', () => ({
  fetchLatestRelease: vi
    .fn()
    .mockResolvedValue({ tag_name: 'v999.0.0', html_url: 'https://example.com' }),
}));

describe('useAppUpdate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAppUpdateFlag();
    mockIsDev = false;
    localStorage.clear();
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should skip the version check in dev mode', () => {
    mockIsDev = true;

    renderHook(() => useAppUpdate());

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(mockNotify).not.toHaveBeenCalled();
  });

  it('should silently ignore missing version.json (404)', async () => {
    // Mock a 404 response
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('Failed to fetch: 404 Not Found'),
    );

    renderHook(() => useAppUpdate());

    // Wait for the async effect to settle
    await vi.waitFor(() => {
      // Should NOT have called notify (silent failure)
      expect(mockNotify).not.toHaveBeenCalled();
    });
  });

  it('should detect a new version when version.json exists', async () => {
    // Mock successful version.json + fs manifest
    mockFsManifest.mockResolvedValue({ files: [] });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ sha: 'v2.0.0', buildAt: '2026-01-01T00:00:00Z' }),
    });

    renderHook(() => useAppUpdate());

    await vi.waitFor(() => {
      // Should notify about the new version
      expect(mockNotify).toHaveBeenCalled();
    });
  });

  it('should not re-fetch if already checked', async () => {
    mockFsManifest.mockResolvedValue({ files: [] });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ sha: 'v2.0.0', buildAt: '2026-01-01T00:00:00Z' }),
    });

    const { rerender } = renderHook(() => useAppUpdate());

    await vi.waitFor(() => {
      expect(mockNotify).toHaveBeenCalledTimes(1);
    });

    // Re-render should NOT trigger another check
    rerender();

    // Wait a bit to ensure no second call
    await new Promise(r => setTimeout(r, 50));
    expect(mockNotify).toHaveBeenCalledTimes(1);
  });

  it('should skip notification when stored version matches fetched version', async () => {
    // Pre-set localStorage with the same version
    localStorage.setItem(
      'fde-desktop:version',
      JSON.stringify({ sha: 'v2.0.0', buildAt: '2026-01-01T00:00:00Z' }),
    );

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ sha: 'v2.0.0', buildAt: '2026-01-01T00:00:00Z' }),
    });

    renderHook(() => useAppUpdate());

    await vi.waitFor(() => {
      // Should not notify if versions match
      expect(mockNotify).not.toHaveBeenCalled();
    });
  });
});
