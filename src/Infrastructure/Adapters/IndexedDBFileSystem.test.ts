// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { IndexedDBFileSystem } from './IndexedDBFileSystem';
import { describeFileSystemAdapter } from './__tests__/FileSystemAdapter.contract';

vi.stubGlobal('localStorage', createLocalStorageMock());

// Manifest SHA test needs to run before contract tests
// because contract tests may leave async state in jsdom
describe('IndexedDBFileSystem - Manifest SHA', () => {
  it('handles SHA operations: save, get, overwrite, clearAll', async () => {
    indexedDB.deleteDatabase('fran-desktop-fs');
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

describe('IndexedDBFileSystem', () => {
  let fs: IndexedDBFileSystem;

  beforeEach(() => {
    indexedDB.deleteDatabase('fran-desktop-fs');
    fs = new IndexedDBFileSystem();
    // Skip initialization for sync operation tests
  });

  describe('sync node operations (without IDB)', () => {
    beforeEach(() => {
      // Bypass initialization for these tests
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('creates a file', () => {
      const file = fs.createFile('test.txt', 'hello', null);
      expect(file.name).toBe('test.txt');
      expect(file.content).toBe('hello');
      expect(file.type).toBe('file');
      expect(fs.getNode(file.id)).toBeDefined();
    });

    it('creates a folder', () => {
      const folder = fs.createFolder('MyFolder', null);
      expect(folder.name).toBe('MyFolder');
      expect(folder.type).toBe('folder');
      expect(fs.getNode(folder.id)).toBeDefined();
    });

    it('creates file in folder', () => {
      const folder = fs.createFolder('MyFolder', null);
      const file = fs.createFile('test.txt', 'hello', folder.id);

      const children = fs.getChildren(folder.id);
      expect(children).toHaveLength(1);
      expect(children[0].id).toBe(file.id);
    });

    it('updates file content', () => {
      const file = fs.createFile('test.txt', 'hello', null);
      const updated = fs.updateFile(file.id, 'new content');
      expect(updated.content).toBe('new content');
    });

    it('moves file between folders', () => {
      const folder1 = fs.createFolder('Folder1', null);
      const folder2 = fs.createFolder('Folder2', null);
      const file = fs.createFile('test.txt', 'hello', folder1.id);

      fs.move(file.id, folder2.id);

      expect(fs.getChildren(folder1.id)).toHaveLength(0);
      expect(fs.getChildren(folder2.id)).toHaveLength(1);
    });

    it('deletes file', () => {
      const file = fs.createFile('test.txt', 'hello', null);
      fs.delete(file.id);
      expect(fs.getNode(file.id)).toBeUndefined();
    });

    it('deletes folder recursively', () => {
      const folder = fs.createFolder('MyFolder', null);
      fs.createFile('test.txt', 'hello', folder.id);

      fs.delete(folder.id);

      expect(fs.getNode(folder.id)).toBeUndefined();
      expect(fs.getAllNodes()).toHaveLength(0);
    });

    it('returns true for empty filesystem', () => {
      expect(fs.isEmpty()).toBe(true);
    });

    it('returns false after creating nodes', () => {
      fs.createFolder('TestFolder', null);
      expect(fs.isEmpty()).toBe(false);
    });

    it('clears all nodes', () => {
      fs.createFolder('TestFolder', null);
      fs.createFile('test.txt', 'hello', null);
      fs.clear();
      expect(fs.isEmpty()).toBe(true);
    });
  });

  describe('seed', () => {
    beforeEach(() => {
      (fs as unknown as { ready: boolean }).ready = true;
    });

    it('seeds filesystem from manifest', () => {
      const manifest = {
        folders: ['Desktop', 'Documents'],
        files: [{ name: 'test.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' }],
      };

      fs.seed(manifest);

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

    it('merges new folders without duplicating', () => {
      const manifest1 = {
        folders: ['Desktop'],
        files: [],
      };
      fs.seed(manifest1);

      const manifest2 = {
        folders: ['Desktop', 'Documents'],
        files: [],
      };
      fs.mergeSeed(manifest2);

      const roots = fs.getRootNodes();
      expect(roots).toHaveLength(2);
    });

    it('merges new files without duplicating', () => {
      const manifest = {
        folders: ['Desktop'],
        files: [],
      };
      fs.seed(manifest);

      fs.mergeSeed({
        folders: ['Desktop'],
        files: [{ name: 'test.txt', folder: 'Desktop', mimeType: 'text/plain', url: '' }],
      });

      const desktop = fs.getRootNodes().find(n => n.name === 'Desktop');
      const children = fs.getChildren(desktop!.id);
      expect(children).toHaveLength(1);
    });

    it('updates url of existing file when manifest url changed', () => {
      // Arrange: seed with old url
      fs.seed({
        folders: ['Desktop'],
        files: [
          { name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: 'old/photo.png' },
        ],
      });

      // Act: mergeSeed with updated url
      fs.mergeSeed({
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

    it('updates url of existing file that had no url', () => {
      // Arrange: seed without url
      fs.seed({
        folders: ['Desktop'],
        files: [{ name: 'photo.png', folder: 'Desktop', mimeType: 'image/png', url: '' }],
      });

      // Act: mergeSeed with proper url
      fs.mergeSeed({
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

    it('creates file with url', () => {
      const file = fs.createFile('image.png', '', null, 'idb://test-hash-123');
      expect(file.url).toBe('idb://test-hash-123');
    });

    it('toBlobUrl returns null for non-idb URLs', async () => {
      const result = await fs.toBlobUrl('https://example.com/file');
      expect(result).toBeNull();
    });

    it('toBlobUrl calls getBlob with the correct hash (no leading slash)', async () => {
      // Arrange — spy on getBlob to verify the hash extracted from the idb:// URL
      const getBlob = vi.spyOn(fs, 'getBlob').mockResolvedValue(null);

      // Act
      await fs.toBlobUrl('idb://abc123def456');

      // Assert — the off-by-one bug would have passed '/abc123def456' instead of 'abc123def456'
      expect(getBlob).toHaveBeenCalledWith('abc123def456');
      expect(getBlob).not.toHaveBeenCalledWith('/abc123def456');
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
