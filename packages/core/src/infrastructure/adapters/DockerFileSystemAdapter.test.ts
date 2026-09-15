// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DockerFileSystemAdapter, setApiBaseUrl } from './DockerFileSystemAdapter';

let mockFetch: ReturnType<typeof vi.fn<any>>;
let originalFetch: typeof fetch;

function createMockResponse(data: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    headers: new Headers(),
    redirected: false,
    type: 'basic' as ResponseType,
    url: '',
    clone: () => createMockResponse(data, ok, status),
    body: null,
    bodyUsed: false,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    blob: () => Promise.resolve(new Blob()),
    formData: () => Promise.resolve(new FormData()),
    text: () => Promise.resolve(JSON.stringify(data)),
    json: () => Promise.resolve(data),
  } as Response;
}

describe('DockerFileSystemAdapter', () => {
  let adapter: DockerFileSystemAdapter;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    mockFetch = vi.fn();
    globalThis.fetch = mockFetch as unknown as typeof fetch;
    adapter = new DockerFileSystemAdapter();
    setApiBaseUrl('/api/fs');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.clearAllMocks();
  });

  describe('createFolder', () => {
    it('should create folder and wait for server confirmation', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ path: '/test-folder', created: true }));

      await adapter.initialize();

      const folder = await adapter.createFolder('test-folder', null);

      expect(folder.name).toBe('test-folder');
      expect(folder.type).toBe('folder');
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenLastCalledWith(
        '/api/fs',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ path: '/test-folder' }),
        }),
      );
    });

    it('should rollback local node if server fails', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ error: 'Server error' }, false, 500));

      await adapter.initialize();

      await expect(adapter.createFolder('test-folder', null)).rejects.toThrow();

      const nodes = adapter.getAllNodes();
      expect(nodes.find(n => n.name === 'test-folder')).toBeUndefined();
    });

    it('should include iconName and iconColor in request when provided', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ path: '/test-folder', created: true }));

      await adapter.initialize();

      await adapter.createFolder('test-folder', null, 'VscFolder', '#ff0000');

      expect(mockFetch).toHaveBeenLastCalledWith(
        '/api/fs',
        expect.objectContaining({
          body: JSON.stringify({
            path: '/test-folder',
            iconName: 'VscFolder',
            iconColor: '#ff0000',
          }),
        }),
      );
    });

    it('should create folder in subdirectory with correct path', async () => {
      mockFetch
        .mockResolvedValueOnce(
          createMockResponse([{ name: 'Desktop', path: '/Desktop', type: 'directory' }]),
        )
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ path: '/Desktop/subfolder', created: true }));

      await adapter.initialize();
      const desktopId = adapter.getRootNodes().find(n => n.name === 'Desktop')?.id;

      const folder = await adapter.createFolder('subfolder', desktopId ?? null);

      expect(folder.name).toBe('subfolder');
      expect(mockFetch).toHaveBeenLastCalledWith(
        '/api/fs',
        expect.objectContaining({
          body: JSON.stringify({ path: '/Desktop/subfolder' }),
        }),
      );
    });
  });

  describe('createFile', () => {
    it('should create file and wait for server confirmation', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(
          createMockResponse({ path: '/test.txt', content: '', encoding: 'utf-8' }),
        );

      await adapter.initialize();

      const file = await adapter.createFile('test.txt', 'hello world', null);

      expect(file.name).toBe('test.txt');
      expect(file.type).toBe('file');
      expect(mockFetch).toHaveBeenLastCalledWith(
        '/api/fs',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ path: '/test.txt', content: 'hello world' }),
        }),
      );
    });

    it('should rollback local node if server fails', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ error: 'Server error' }, false, 500));

      await adapter.initialize();

      await expect(adapter.createFile('test.txt', 'content', null)).rejects.toThrow();

      const nodes = adapter.getAllNodes();
      expect(nodes.find(n => n.name === 'test.txt')).toBeUndefined();
    });

    it('should create file in subdirectory with correct path', async () => {
      mockFetch
        .mockResolvedValueOnce(
          createMockResponse([{ name: 'Documents', path: '/Documents', type: 'directory' }]),
        )
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(
          createMockResponse({ path: '/Documents/notes.txt', content: '', encoding: 'utf-8' }),
        );

      await adapter.initialize();
      const docsId = adapter.getRootNodes().find(n => n.name === 'Documents')?.id;

      const file = await adapter.createFile('notes.txt', 'my notes', docsId ?? null);

      expect(file.name).toBe('notes.txt');
      expect(mockFetch).toHaveBeenLastCalledWith(
        '/api/fs',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ path: '/Documents/notes.txt', content: 'my notes' }),
        }),
      );
    });
  });

  describe('delete', () => {
    it('should delete node and sync with server', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ path: '/test-folder', created: true }))
        .mockResolvedValueOnce(createMockResponse({ path: '/test-folder', deleted: true }));

      await adapter.initialize();
      const folder = await adapter.createFolder('test-folder', null);

      await adapter.delete(folder.id);

      const nodes = adapter.getAllNodes();
      expect(nodes.find(n => n.id === folder.id)).toBeUndefined();
    });

    it('throws for an id it never handed out instead of silently skipping the server call', async () => {
      mockFetch.mockResolvedValueOnce(createMockResponse([]));
      await adapter.initialize();
      mockFetch.mockClear();

      await expect(adapter.delete('never-issued-id')).rejects.toThrow(/never-issued-id/);

      const deleteCalls = mockFetch.mock.calls.filter(
        ([, init]) => (init as RequestInit | undefined)?.method === 'DELETE',
      );
      expect(deleteCalls).toHaveLength(0);
    });

    it('throws when the server refuses the delete', async () => {
      mockFetch
        .mockResolvedValueOnce(createMockResponse([]))
        .mockResolvedValueOnce(createMockResponse({ path: '/test-folder', created: true }))
        .mockResolvedValueOnce(createMockResponse({ error: 'locked' }, false, 500));

      await adapter.initialize();
      const folder = await adapter.createFolder('test-folder', null);

      await expect(adapter.delete(folder.id)).rejects.toThrow('HTTP 500');
    });
  });

  describe('initialize', () => {
    it('should load filesystem from server on init', async () => {
      mockFetch.mockResolvedValueOnce(
        createMockResponse([
          { name: 'Desktop', path: '/Desktop', type: 'directory' },
          { name: 'readme.md', path: '/readme.md', type: 'file' },
        ]),
      );

      await adapter.initialize();

      const nodes = adapter.getAllNodes();
      expect(nodes.find(n => n.name === 'Desktop')).toBeDefined();
      expect(nodes.find(n => n.name === 'readme.md')).toBeDefined();
    });
  });

  describe('drag-and-drop operations', () => {
    // These tests verify the behaviour differences between DockerFileSystemAdapter
    // and IndexedDBFileSystem that matter for drag-and-drop:
    //   - move() sends a network request and throws on failure (visible error)
    //   - createFile() used by copyNode also throws on failure (visible error)
    //   - Cache is only updated AFTER a successful server response

    describe('move', () => {
      it('sends a MOVE request with correct oldPath and newPath', async () => {
        // Arrange — root file, moved to Desktop folder
        mockFetch
          .mockResolvedValueOnce(
            createMockResponse([
              { name: 'Desktop', path: '/Desktop', type: 'directory' },
              { name: 'photo.png', path: '/photo.png', type: 'file' },
            ]),
          )
          .mockResolvedValueOnce(createMockResponse([]))
          .mockResolvedValueOnce(createMockResponse({}));

        await adapter.initialize();
        const desktopId = adapter.getRootNodes().find(n => n.name === 'Desktop')?.id ?? null;
        const photoId = adapter.getAllNodes().find(n => n.name === 'photo.png')?.id ?? '';

        // Act
        await adapter.move(photoId, desktopId);

        // Assert — last fetch is the move request
        const lastCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
        expect(lastCall[0]).toContain('action=move');
        expect(lastCall[0]).toContain(encodeURIComponent('/photo.png'));
        expect(lastCall[0]).toContain(encodeURIComponent('/Desktop/photo.png'));
      });

      it('updates parentId in cache after successful move', async () => {
        // Arrange
        mockFetch
          .mockResolvedValueOnce(
            createMockResponse([
              { name: 'Desktop', path: '/Desktop', type: 'directory' },
              { name: 'photo.png', path: '/photo.png', type: 'file' },
            ]),
          )
          .mockResolvedValueOnce(createMockResponse([]))
          .mockResolvedValueOnce(createMockResponse({}));

        await adapter.initialize();
        const desktopId = adapter.getRootNodes().find(n => n.name === 'Desktop')?.id ?? null;
        const photoId = adapter.getAllNodes().find(n => n.name === 'photo.png')?.id ?? '';

        // Act
        const moved = await adapter.move(photoId, desktopId);

        // Assert
        expect(moved.parentId).toBe(desktopId);
        expect(adapter.getAllNodes().find(n => n.id === photoId)?.parentId).toBe(desktopId);
      });

      it('throws and does NOT update cache when server returns an error', async () => {
        // Arrange — root file moved to root again (null→null) to keep path resolution simple.
        // The important invariant is that the cache is NOT mutated when the server rejects.
        mockFetch
          .mockResolvedValueOnce(
            createMockResponse([{ name: 'photo.png', path: '/photo.png', type: 'file' }]),
          )
          .mockResolvedValueOnce(createMockResponse({ error: 'Permission denied' }, false, 403));

        await adapter.initialize();
        const photoId = adapter.getAllNodes().find(n => n.name === 'photo.png')?.id ?? '';
        const originalParentId =
          adapter.getAllNodes().find(n => n.id === photoId)?.parentId ?? null;

        // Act & Assert — move to root (null so path resolves), server rejects
        await expect(adapter.move(photoId, null)).rejects.toThrow('Permission denied');

        // Cache must not have been mutated
        expect(adapter.getAllNodes().find(n => n.id === photoId)?.parentId ?? null).toBe(
          originalParentId,
        );
      });

      it('throws when node does not exist', async () => {
        // Arrange
        mockFetch.mockResolvedValueOnce(createMockResponse([]));
        await adapter.initialize();

        // Act & Assert
        await expect(adapter.move('nonexistent-id', null)).rejects.toThrow('Node not found');
      });

      it('throws when trying to move a folder into itself', async () => {
        // Arrange
        mockFetch
          .mockResolvedValueOnce(
            createMockResponse([{ name: 'Folder', path: '/Folder', type: 'directory' }]),
          )
          .mockResolvedValueOnce(createMockResponse([]));

        await adapter.initialize();
        const folderId = adapter.getRootNodes().find(n => n.name === 'Folder')?.id ?? '';

        // Act & Assert
        await expect(adapter.move(folderId, folderId)).rejects.toThrow(
          'Cannot move a folder into itself',
        );
      });

      it('throws on network failure (fetch rejects)', async () => {
        // Arrange — simulates timeout or offline
        mockFetch
          .mockResolvedValueOnce(
            createMockResponse([{ name: 'photo.png', path: '/photo.png', type: 'file' }]),
          )
          .mockRejectedValueOnce(new Error('Network timeout'));

        await adapter.initialize();
        const photoId = adapter.getAllNodes().find(n => n.name === 'photo.png')?.id ?? '';

        // Act & Assert
        await expect(adapter.move(photoId, null)).rejects.toThrow('Network timeout');
      });
    });

    describe('createFile (used by copyNode drag-and-drop)', () => {
      it('throws and rolls back cache when server returns an error during copy', async () => {
        // Arrange — copy flow: createFile is called by copyFolderRecursive / executeMoveOrCopy
        mockFetch
          .mockResolvedValueOnce(createMockResponse([]))
          .mockResolvedValueOnce(createMockResponse({ error: 'Disk full' }, false, 507));

        await adapter.initialize();

        // Act & Assert
        await expect(adapter.createFile('copy.txt', 'content', null)).rejects.toThrow();

        // Rollback: node must not remain in cache
        expect(adapter.getAllNodes().find(n => n.name === 'copy.txt')).toBeUndefined();
      });

      it('throws on network failure during copy', async () => {
        // Arrange
        mockFetch
          .mockResolvedValueOnce(createMockResponse([]))
          .mockRejectedValueOnce(new Error('Network timeout'));

        await adapter.initialize();

        // Act & Assert
        await expect(adapter.createFile('copy.txt', 'content', null)).rejects.toThrow(
          'Network timeout',
        );
      });
    });
  });
});
