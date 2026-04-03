import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Reset module state between tests by re-importing each time
// We use vi.isolateModules to get a fresh module with reset module-level state

describe.skip('customApps', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── fetchAppManifest ────────────────────────────────────────────────────────
  describe('fetchAppManifest', () => {
    it('should return null on 404', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));

      const { fetchAppManifest } = await import('../../src/constants/customApps');

      // Act
      const result = await fetchAppManifest(true);

      // Assert
      expect(result).toBeNull();
    });

    it('should return parsed data on 200', async () => {
      // Arrange
      const manifest = {
        version: '1.0.0',
        generated: '2026-01-01T00:00:00.000Z',
        apps: [
          {
            id: 'my-app',
            name: 'My App',
            version: '1.0.0',
            icon: '📦',
            entry: 'index.js',
            window: {},
          },
        ],
      };
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(manifest) }),
      );

      const { fetchAppManifest } = await import('../../src/constants/customApps');

      // Act
      const result = await fetchAppManifest(true);

      // Assert
      expect(result).not.toBeNull();
      expect(result!.apps).toHaveLength(1);
      expect(result!.apps[0].id).toBe('my-app');
    });

    it('should use cache within TTL (fetch only called once)', async () => {
      // Arrange
      const manifest = {
        version: '1.0.0',
        generated: '2026-01-01T00:00:00.000Z',
        apps: [],
      };
      const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: () => Promise.resolve(manifest) });
      vi.stubGlobal('fetch', fetchMock);

      const { fetchAppManifest } = await import('../../src/constants/customApps');

      // Act — first call populates cache
      await fetchAppManifest(true);
      // Second call within TTL should use cache
      await fetchAppManifest();

      // Assert
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should bypass cache when forceRefresh is true', async () => {
      // Arrange
      const manifest = {
        version: '1.0.0',
        generated: '2026-01-01T00:00:00.000Z',
        apps: [],
      };
      const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: () => Promise.resolve(manifest) });
      vi.stubGlobal('fetch', fetchMock);

      const { fetchAppManifest } = await import('../../src/constants/customApps');

      // Act
      await fetchAppManifest(true);
      await fetchAppManifest(true);

      // Assert
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('should return null when fetch throws', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

      const { fetchAppManifest } = await import('../../src/constants/customApps');

      // Act
      const result = await fetchAppManifest(true);

      // Assert
      expect(result).toBeNull();
    });
  });

  // ── syncWithServer ──────────────────────────────────────────────────────────
  describe('syncWithServer', () => {
    const appA = {
      id: 'app-a',
      name: 'App A',
      version: '1.0.0',
      icon: '📦',
      entry: 'index.js',
      window: {},
    };
    const appB = {
      id: 'app-b',
      name: 'App B',
      version: '1.0.0',
      icon: '📦',
      entry: 'index.js',
      window: {},
    };

    it('should return correct added/removed diff', async () => {
      // Arrange
      const serverManifest = { version: '1.0.0', generated: '', apps: [appB] };
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(serverManifest) }),
      );

      const { syncWithServer } = await import('../../src/constants/customApps');
      const currentRegisteredApps = { 'app-a': appA };

      // Act
      const { added, removed } = await syncWithServer(currentRegisteredApps);

      // Assert
      expect(added.map(a => a.id)).toEqual(['app-b']);
      expect(removed).toEqual(['app-a']);
    });

    it('should return empty diff when manifests match', async () => {
      // Arrange
      const serverManifest = { version: '1.0.0', generated: '', apps: [appA] };
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(serverManifest) }),
      );

      const { syncWithServer } = await import('../../src/constants/customApps');
      const currentRegisteredApps = { 'app-a': appA };

      // Act
      const { added, removed } = await syncWithServer(currentRegisteredApps);

      // Assert
      expect(added).toHaveLength(0);
      expect(removed).toHaveLength(0);
    });

    it('should return empty diff when manifest fetch fails', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

      const { syncWithServer } = await import('../../src/constants/customApps');
      const currentRegisteredApps = { 'app-a': appA };

      // Act
      const { added, removed } = await syncWithServer(currentRegisteredApps);

      // Assert
      expect(added).toHaveLength(0);
      expect(removed).toHaveLength(0);
    });
  });

  // ── cache utilities ─────────────────────────────────────────────────────────
  describe('cache utilities', () => {
    it('updateManifestCache should add a new app to an empty cache', async () => {
      // Arrange
      const { updateManifestCache, getCachedManifest, clearManifestCache } =
        await import('../../src/constants/customApps');
      clearManifestCache();

      const app = {
        id: 'new-app',
        name: 'New App',
        version: '1.0.0',
        icon: '📦',
        entry: 'index.js',
        window: {},
      };

      // Act
      updateManifestCache(app);

      // Assert
      const cached = getCachedManifest();
      expect(cached).not.toBeNull();
      expect(cached!.apps.some(a => a.id === 'new-app')).toBe(true);
    });

    it('updateManifestCache should update an existing app', async () => {
      // Arrange
      const { updateManifestCache, getCachedManifest, clearManifestCache } =
        await import('../../src/constants/customApps');
      clearManifestCache();

      const app = {
        id: 'app-x',
        name: 'App X',
        version: '1.0.0',
        icon: '📦',
        entry: 'index.js',
        window: {},
      };
      updateManifestCache(app);

      const updated = { ...app, name: 'App X Updated', version: '2.0.0' };

      // Act
      updateManifestCache(updated);

      // Assert
      const cached = getCachedManifest();
      const entry = cached!.apps.find(a => a.id === 'app-x');
      expect(entry).toBeDefined();
      expect(entry!.name).toBe('App X Updated');
      expect(cached!.apps.filter(a => a.id === 'app-x')).toHaveLength(1);
    });

    it('removeFromManifestCache should remove an app from the cache', async () => {
      // Arrange
      const {
        updateManifestCache,
        removeFromManifestCache,
        getCachedManifest,
        clearManifestCache,
      } = await import('../../src/constants/customApps');
      clearManifestCache();

      const app = {
        id: 'remove-me',
        name: 'Remove Me',
        version: '1.0.0',
        icon: '📦',
        entry: 'index.js',
        window: {},
      };
      updateManifestCache(app);

      // Act
      removeFromManifestCache('remove-me');

      // Assert
      const cached = getCachedManifest();
      expect(cached!.apps.some(a => a.id === 'remove-me')).toBe(false);
    });

    it('removeFromManifestCache should be a no-op when cache is empty', async () => {
      // Arrange
      const { removeFromManifestCache, clearManifestCache } =
        await import('../../src/constants/customApps');
      clearManifestCache();

      // Act & Assert — should not throw
      expect(() => removeFromManifestCache('nonexistent')).not.toThrow();
    });
  });
});
