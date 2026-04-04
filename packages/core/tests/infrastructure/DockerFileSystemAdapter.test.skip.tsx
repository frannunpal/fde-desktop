import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { describeFileSystemAdapter } from '../../src/infrastructure/adapters/__tests__/FileSystemAdapter.contract';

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
      // second call for readdir on the subdirectory
      mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize();

      expect(mockFetch).toHaveBeenCalledWith('/api/fs?action=readdir&path=/');
    });

    it('posts file content on createFile', async () => {
      mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize();

      vi.clearAllMocks();
      mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

      await adapter.createFile('test.txt', 'hello', null);

      expect(mockFetch).toHaveBeenCalled();
    });

    it('handles API errors gracefully on initialize', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();

      await expect(adapter.initialize()).resolves.not.toThrow();
    });
  });

  describe('clearAll', () => {
    it('clears all nodes', async () => {
      mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize();

      await adapter.createFile('test.txt', 'content', null);
      await adapter.createFolder('Folder', null);

      await adapter.clearAll();

      expect(adapter.isEmpty()).toBe(true);
    });
  });

  describe('Docker-specific functionality', () => {
    it('uses /api/fs endpoint', async () => {
      mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve([]) });

      const { DockerFileSystemAdapter } = await import('./DockerFileSystemAdapter');
      const adapter = new DockerFileSystemAdapter();
      await adapter.initialize();

      expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('/api/fs'));
    });
  });
});
