// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { IndexedDBFileSystem } from '../../src/infrastructure/adapters/IndexedDBFileSystem';
import { describeFileSystemAdapter } from '../../src/infrastructure/adapters/__tests__/FileSystemAdapter.contract';

vi.stubGlobal('localStorage', createLocalStorageMock());

// Manifest SHA test needs to run before contract tests
// because contract tests may leave async state in jsdom
describe('IndexedDBFileSystem - Manifest SHA', () => {
  it('handles SHA operations: save, get, overwrite, clearAll', async () => {
    indexedDB.deleteDatabase('fde-desktop-fs');
    const testFs = new IndexedDBFileSystem();
    await testFs.initialize();

    let sha = await testFs.getManifestSha();
    expect(sha).toBeNull();

    await testFs.saveManifestSha('first-sha');
    sha = await testFs.getManifestSha();
    expect(sha).toBe('first-sha');

    await testFs.saveManifestSha('second-sha');
    sha = await testFs.getManifestSha();
    expect(sha).toBe('second-sha');

    await testFs.clearAll();
    sha = await testFs.getManifestSha();
    expect(sha).toBeNull();
  }, 15000);
});

// Contract tests - ensures parity with DockerFileSystemAdapter
// skipInit: sync tests bypass IndexedDB initialization
// skipAfterEach: avoid async cleanup interfering with subsequent tests in jsdom
describeFileSystemAdapter(
  'IndexedDBFileSystem',
  () => {
    const fs = new IndexedDBFileSystem();
    (fs as unknown as { ready: boolean }).ready = true;
    return fs;
  },
  {
    skipInit: true,
    skipAsync: false,
    skipClear: true,
    skipManifest: true,
    skipAfterEach: true,
  },
);

vi.stubGlobal('localStorage', createLocalStorageMock());

describe('IndexedDBFileSystem', () => {
  let fs: IndexedDBFileSystem;

  beforeEach(() => {
    indexedDB.deleteDatabase('fde-desktop-fs');
    fs = new IndexedDBFileSystem();
    // Skip initialization for sync operation tests
  });

  describe('node operations (without IDB)', () => {
    beforeEach(() => {
      // Bypass initialization for these tests
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('creates a file', async () => {
      const file = await fs.createFile('test.txt', 'hello', null);
      expect(file.name).toBe('test.txt');
      expect(file.content).toBe('hello');
      expect(file.type).toBe('file');
      expect(fs.getNode(file.id)).toBeDefined();
    });

    it('creates a folder', async () => {
      const folder = await fs.createFolder('MyFolder', null);
      expect(folder.name).toBe('MyFolder');
      expect(folder.type).toBe('folder');
      expect(fs.getNode(folder.id)).toBeDefined();
    });

    it('creates file in folder', async () => {
      const folder = await fs.createFolder('MyFolder', null);
      const file = await fs.createFile('test.txt', 'hello', folder.id);

      const children = fs.getChildren(folder.id);
      expect(children).toHaveLength(1);
      expect(children[0].id).toBe(file.id);
    });

    it('updates file content', async () => {
      const file = await fs.createFile('test.txt', 'hello', null);
      const updated = await fs.updateFile(file.id, 'new content');
      expect(updated.content).toBe('new content');
    });

    it('moves file between folders', async () => {
      const folder1 = await fs.createFolder('Folder1', null);
      const folder2 = await fs.createFolder('Folder2', null);
      const file = await fs.createFile('test.txt', 'hello', folder1.id);

      await fs.move(file.id, folder2.id);

      expect(fs.getChildren(folder1.id)).toHaveLength(0);
      expect(fs.getChildren(folder2.id)).toHaveLength(1);
    });

    it('deletes file', async () => {
      const file = await fs.createFile('test.txt', 'hello', null);
      await fs.delete(file.id);
      expect(fs.getNode(file.id)).toBeUndefined();
    });

    it('deletes folder recursively', async () => {
      const folder = await fs.createFolder('MyFolder', null);
      await fs.createFile('test.txt', 'hello', folder.id);

      await fs.delete(folder.id);

      expect(fs.getNode(folder.id)).toBeUndefined();
      expect(fs.getAllNodes()).toHaveLength(0);
    });

    it('returns true for empty filesystem', () => {
      expect(fs.isEmpty()).toBe(true);
    });

    it('returns false after creating nodes', async () => {
      await fs.createFolder('TestFolder', null);
      expect(fs.isEmpty()).toBe(false);
    });

    it('clears all nodes', async () => {
      await fs.createFolder('TestFolder', null);
      await fs.createFile('test.txt', 'hello', null);
      await fs.clearAll();
      expect(fs.isEmpty()).toBe(true);
    });
  });

  describe('seed', () => {
    beforeEach(() => {
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('seeds filesystem from manifest', async () => {
      const manifest = {
        folders: ['Desktop', 'Documents'],
        files: [{ name: 'test.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' }],
      };

      await fs.seed(manifest);

      const roots = fs.getRootNodes();
      expect(roots).toHaveLength(2);

      const desktop = roots.find(n => n.name === 'Desktop');
      expect(desktop).toBeDefined();
      expect(desktop?.type).toBe('folder');
    });
  });

  describe('mergeSeed', () => {
    beforeEach(() => {
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('merges new folders without duplicating', async () => {
      await fs.seed({ folders: ['Desktop'], files: [] });
      await fs.mergeSeed({ folders: ['Desktop', 'Documents'], files: [] });

      const roots = fs.getRootNodes();
      expect(roots).toHaveLength(2);
    });

    it('merges new files without duplicating', async () => {
      await fs.seed({ folders: ['Desktop'], files: [] });
      await fs.mergeSeed({
        folders: ['Desktop'],
        files: [{ name: 'test.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' }],
      });

      const desktop = fs.getRootNodes().find(n => n.name === 'Desktop');
      const children = fs.getChildren(desktop!.id);
      expect(children).toHaveLength(1);
    });

    it('updates url of existing file when manifest url changed', async () => {
      // Arrange: seed with old url
      await fs.seed({
        folders: ['Desktop'],
        files: [
          { name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: 'old/photo.png' },
        ],
      });

      // Act: mergeSeed with updated url
      await fs.mergeSeed({
        folders: ['Desktop'],
        files: [
          { name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: 'Desktop/photo.png' },
        ],
      });

      // Assert: url updated, no duplicate
      const desktop = fs.getRootNodes().find(n => n.name === 'Desktop')!;
      const children = fs.getChildren(desktop.id);
      expect(children).toHaveLength(1);
      expect((children[0] as { url?: string }).url).toBe('Desktop/photo.png');
    });

    it('updates url of existing file that had no url', async () => {
      // Arrange: seed without url
      await fs.seed({
        folders: ['Desktop'],
        files: [{ name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: '' }],
      });

      // Act: mergeSeed with proper url
      await fs.mergeSeed({
        folders: ['Desktop'],
        files: [
          { name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: 'Desktop/photo.png' },
        ],
      });

      // Assert: url updated
      const desktop = fs.getRootNodes().find(n => n.name === 'Desktop')!;
      const children = fs.getChildren(desktop.id);
      expect((children[0] as { url?: string }).url).toBe('Desktop/photo.png');
    });
  });

  describe('url handling', () => {
    beforeEach(() => {
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('creates file with url', async () => {
      const file = await fs.createFile('image.png', '', null, 'idb://test-hash-123');
      expect(file.url).toBe('idb://test-hash-123');
    });

    it('toBlobUrl returns null for non-idb URLs', async () => {
      const result = await fs.toBlobUrl('https://example.com/file');
      expect(result).toBeNull();
    });

    it('toBlobUrl calls getBlob with the full idb:// URL', async () => {
      // Arrange — spy on getBlob to verify the full URL is passed
      const getBlob = vi.spyOn(fs, 'getBlob').mockResolvedValue(null);

      // Act
      await fs.toBlobUrl('idb://abc123def456');

      // Assert — getBlob receives the full idb:// URL; implementation strips prefix internally
      expect(getBlob).toHaveBeenCalledWith('idb://abc123def456');
    });

    it('toBlobUrl returns null when blob is not found in storage', async () => {
      // Arrange
      vi.spyOn(fs, 'getBlob').mockResolvedValue(null);

      // Act
      const result = await fs.toBlobUrl('idb://nonexistent-hash-abc123');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('isReady', () => {
    it('returns false initially', () => {
      expect(fs.isReady()).toBe(false);
    });

    it('returns true after setting ready flag', () => {
      (fs as unknown as { ready: boolean }).ready = true;
      expect(fs.isReady()).toBe(true);
    });
  });

  describe('hashBlob import', () => {
    it('can import hashBlob utility', async () => {
      const { hashBlob } = await import('@/Shared/Utils/hashBlob');
      const blob = new Blob(['test']);
      const hash = await hashBlob(blob);
      expect(hash).toHaveLength(64);
    });
  });
});
