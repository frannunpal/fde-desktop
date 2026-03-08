// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

vi.stubGlobal('__APP_VERSION__', '0.1.3');

const VERSION_KEY = 'fran-desktop:version';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useDesktopStore, clearFileSystem } = await import('@presentation/Store/desktopStore');
const { useAppUpdate, resetAppUpdateFlag } = await import('./useAppUpdate');

const makeWebFetchMock = (remoteSha: string, manifestFolders: string[] = []) =>
  vi.fn((url: string) => {
    if ((url as string).includes('version.json')) {
      return Promise.resolve({
        json: () => Promise.resolve({ sha: remoteSha, buildAt: '2026-02-27T00:00:00Z' }),
      });
    }
    if ((url as string).includes('fs-manifest.json')) {
      return Promise.resolve({
        json: () => Promise.resolve({ folders: manifestFolders, files: [] }),
      });
    }
    return Promise.reject(new Error(`Unknown URL: ${url}`));
  });

const makeReleaseFetchMock = (tagName: string, htmlUrl = 'https://github.com/release') =>
  vi.fn(() =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve({
          tag_name: tagName,
          html_url: htmlUrl,
          assets: [],
        }),
    }),
  );

const setElectronUserAgent = () => {
  vi.stubGlobal('navigator', {
    ...navigator,
    userAgent: 'Mozilla/5.0 Electron/28.0.0',
  });
};

const setBrowserUserAgent = () => {
  vi.stubGlobal('navigator', {
    ...navigator,
    userAgent: 'Mozilla/5.0 Chrome/120.0.0',
  });
};

const { mergeSeed, mergeDesktopApps, addNotification } = useDesktopStore.getState();

describe('useAppUpdate', () => {
  beforeEach(async () => {
    resetAppUpdateFlag();
    localStorageMock.clear();
    vi.clearAllMocks();
    clearFileSystem();
    useDesktopStore.setState({
      windows: [],
      icons: [],
      fsNodes: [],
      notifications: [],
      mergeSeed,
      mergeDesktopApps,
      addNotification,
    });
    setBrowserUserAgent();
    await act(async () => {});
  });

  describe('web update (non-Electron)', () => {
    it('should do nothing when remote sha matches stored version', async () => {
      // Arrange
      localStorageMock.setItem(
        VERSION_KEY,
        JSON.stringify({ sha: 'abc123', buildAt: '2026-01-01T00:00:00Z' }),
      );
      vi.stubGlobal('fetch', makeWebFetchMock('abc123'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });

    it('should add update notification on first load (no stored version)', async () => {
      // Arrange
      vi.stubGlobal('fetch', makeWebFetchMock('abc123'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const notifications = useDesktopStore.getState().notifications;
      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].title).toBe('New version available!');
      expect(notifications[0].fcIcon).toBe('FcEngineering');
    });

    it('should add update notification when sha differs from stored version', async () => {
      // Arrange
      localStorageMock.setItem(
        VERSION_KEY,
        JSON.stringify({ sha: 'old111', buildAt: '2026-01-01T00:00:00Z' }),
      );
      vi.stubGlobal('fetch', makeWebFetchMock('new999'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const notifications = useDesktopStore.getState().notifications;
      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].title).toBe('New version available!');
    });

    it('should not fetch fs-manifest when sha matches', async () => {
      // Arrange
      localStorageMock.setItem(
        VERSION_KEY,
        JSON.stringify({ sha: 'same', buildAt: '2026-01-01T00:00:00Z' }),
      );
      const fetchMock = makeWebFetchMock('same');
      vi.stubGlobal('fetch', fetchMock);

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const calls = fetchMock.mock.calls.map(c => c[0] as string);
      expect(calls.some(url => url.includes('fs-manifest.json'))).toBe(false);
    });

    it('should call mergeSeed and mergeDesktopApps and add notification when sha differs', async () => {
      // Arrange
      localStorageMock.setItem(
        VERSION_KEY,
        JSON.stringify({ sha: 'old', buildAt: '2026-01-01T00:00:00Z' }),
      );
      vi.stubGlobal('fetch', makeWebFetchMock('new', ['Desktop']));
      const mergeSeedSpy = vi.fn();
      const mergeDesktopAppsSpy = vi.fn();
      const addNotificationSpy = vi.fn();
      useDesktopStore.setState({
        mergeSeed: mergeSeedSpy,
        mergeDesktopApps: mergeDesktopAppsSpy,
        addNotification: addNotificationSpy,
      } as unknown as Parameters<typeof useDesktopStore.setState>[0]);

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(mergeSeedSpy).toHaveBeenCalledOnce();
      expect(mergeDesktopAppsSpy).toHaveBeenCalledOnce();
      expect(addNotificationSpy).toHaveBeenCalledOnce();
      const notificationCall = addNotificationSpy.mock.calls[0][0];
      expect(notificationCall.title).toBe('New version available!');
      expect(notificationCall.message).toBe('Close this notification to install it.');
      expect(notificationCall.fcIcon).toBe('FcEngineering');
      expect(typeof notificationCall.onClose).toBe('function');
    });

    it('should write the new version to localStorage after a successful update', async () => {
      // Arrange
      vi.stubGlobal('fetch', makeWebFetchMock('newsha'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const stored = JSON.parse(localStorageMock.getItem(VERSION_KEY) ?? 'null') as {
        sha: string;
      } | null;
      expect(stored?.sha).toBe('newsha');
    });

    it('should handle fetch errors silently (no notification added)', async () => {
      // Arrange
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.reject(new Error('Network error'))),
      );

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });

    it('should not run the check twice when mounted again (module-level guard)', async () => {
      // Arrange
      const fetchMock = makeWebFetchMock('abc');
      vi.stubGlobal('fetch', fetchMock);

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const versionFetchCalls = fetchMock.mock.calls.filter(c =>
        (c[0] as string).includes('version.json'),
      );
      expect(versionFetchCalls).toHaveLength(1);
    });
  });

  describe('Electron update', () => {
    it('should notify when a newer version is available', async () => {
      // Arrange
      setElectronUserAgent();
      vi.stubGlobal('fetch', makeReleaseFetchMock('v0.2.0', 'https://github.com/releases/v0.2.0'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      const notifications = useDesktopStore.getState().notifications;
      expect(notifications).toHaveLength(1);
      expect(notifications[0].title).toBe('Update v0.2.0 available!');
    });

    it('should not notify when version is the same', async () => {
      // Arrange
      setElectronUserAgent();
      vi.stubGlobal('fetch', makeReleaseFetchMock('v0.1.3'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });

    it('should not notify when remote version is older', async () => {
      // Arrange
      setElectronUserAgent();
      vi.stubGlobal('fetch', makeReleaseFetchMock('v0.1.2'));

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });

    it('should handle fetch errors silently', async () => {
      // Arrange
      setElectronUserAgent();
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.reject(new Error('Network error'))),
      );

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(useDesktopStore.getState().notifications).toHaveLength(0);
    });

    it('should not run the check twice (module-level guard)', async () => {
      // Arrange
      setElectronUserAgent();
      const fetchMock = makeReleaseFetchMock('v0.2.0');
      vi.stubGlobal('fetch', fetchMock);

      // Act
      await act(async () => {
        renderHook(() => useAppUpdate());
      });
      await act(async () => {
        renderHook(() => useAppUpdate());
      });

      // Assert
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
