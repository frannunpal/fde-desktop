// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DockerFileSystemAdapter, setApiBaseUrl } from './DockerFileSystemAdapter';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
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
});
