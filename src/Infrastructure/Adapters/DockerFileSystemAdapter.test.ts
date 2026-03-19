import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { describeFileSystemAdapter } from './__tests__/FileSystemAdapter.contract';

const mockFetch = vi.fn();
(global as unknown as { fetch: typeof mockFetch }).fetch = mockFetch;

describe('DockerFileSystemAdapter - Contract Tests', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describeFileSystemAdapter(
    'DockerFileSystemAdapter',
    async () => {
      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      return new DockerFileSystemAdapter();
    },
    {
      skipAsync: false,
      skipClear: true,
      skipManifest: true,
    },
  );
});

describe('DockerFileSystemAdapter', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('API communication', () => {
    it('fetches directory listing on initialize', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve([
            { name: 'file.txt', path: '/file.txt', type: 'file' },
            { name: 'folder', path: '/folder', type: 'directory' },
          ]),
      });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize?.();

      expect(mockFetch).toHaveBeenCalledWith('/api/fs?action=readdir&path=/');
    });

    it('posts file content on createFile', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize?.();

      vi.clearAllMocks();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ path: '/test.txt', content: 'hello' }),
      });

      adapter.createFile('test.txt', 'hello', null);

      expect(mockFetch).toHaveBeenCalled();
    });

    it('handles API errors gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();

      await expect(adapter.initialize?.()).resolves.not.toThrow();
    });
  });

  describe('clearAll', () => {
    it('clears all nodes', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize?.();

      adapter.createFile('test.txt', 'content', null);
      adapter.createFolder('Folder', null);

      await adapter.clearAll?.();

      expect(adapter.isEmpty?.()).toBe(true);
    });
  });

  describe('reset', () => {
    it('resets adapter state', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize?.();

      adapter.createFile('test.txt', 'content', null);
      adapter.reset();

      expect(adapter.isReady?.()).toBe(false);
      expect(adapter.getAllNodes()).toHaveLength(0);
    });
  });

  describe('Docker-specific functionality', () => {
    it('uses /api/fs endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]),
      });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize?.();

      expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('/api/fs'));
    });
  });
});
