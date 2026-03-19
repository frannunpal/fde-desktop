import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import type { IFileSystem } from '@/Shared/Interfaces/IFileSystem';
import type { FileNode } from '@/Shared/Interfaces/FileNode';

/**
 * Contract tests for IFileSystem implementations.
 * Both IndexedDBFileSystem and DockerFileSystemAdapter must pass these tests.
 *
 * This ensures parity between browser and Docker environments.
 */

export interface FileSystemAdapterTestOptions {
  skipAsync?: boolean;
  skipClear?: boolean;
  skipManifest?: boolean;
  skipInit?: boolean;
  setup?: () => Promise<void> | void;
  teardown?: () => Promise<void> | void;
  skipAfterEach?: boolean;
}

/**
 * Run contract tests against any IFileSystem implementation.
 *
 * @param name - Name of the adapter being tested
 * @param createAdapter - Factory function to create adapter instance
 * @param options - Test options (skip certain tests if needed)
 *
 * @example
 * ```ts
 * import { describeFileSystemAdapter } from './__tests__/FileSystemAdapter.contract.test';
 * import { IndexedDBFileSystem } from './IndexedDBFileSystem';
 *
 * describeFileSystemAdapter('IndexedDBFileSystem', () => new IndexedDBFileSystem());
 * ```
 */
export function describeFileSystemAdapter(
  name: string,
  createAdapter: () => IFileSystem | Promise<IFileSystem>,
  options: FileSystemAdapterTestOptions = {},
): void {
  describe(`IFileSystem Contract: ${name}`, () => {
    let fs: IFileSystem;

    beforeEach(async () => {
      if (options.setup) {
        await options.setup();
      }
      fs = await createAdapter();
      if (!options.skipInit && fs.initialize) {
        await fs.initialize();
      }
    });

    afterEach(async () => {
      if (options.skipAfterEach) {
        return;
      }
      if (fs.clearAll) {
        await fs.clearAll();
      } else if (fs.clear) {
        fs.clear();
      }
      if (options.teardown) {
        await options.teardown();
      }
    });

    describe('Node Creation', () => {
      it('creates a file with correct properties', () => {
        const file = fs.createFile('test.txt', 'hello', null);

        expect(file.name).toBe('test.txt');
        expect(file.type).toBe('file');
        expect(file.content).toBe('hello');
        expect(file.parentId).toBeNull();
        expect(file.id).toBeDefined();
        expect(typeof file.id).toBe('string');
      });

      it('creates a folder with correct properties', () => {
        const folder = fs.createFolder('MyFolder', null);

        expect(folder.name).toBe('MyFolder');
        expect(folder.type).toBe('folder');
        expect(folder.parentId).toBeNull();
        expect(folder.id).toBeDefined();
        expect(typeof folder.id).toBe('string');
      });

      it('creates file with optional URL', () => {
        const file = fs.createFile('test.txt', 'hello', null, 'https://example.com/file.txt');

        expect(file.url).toBe('https://example.com/file.txt');
      });

      it('creates folder with optional icon properties', () => {
        const folder = fs.createFolder('MyFolder', null, 'star', '#FF0000');

        expect(folder.name).toBe('MyFolder');
        expect(folder.type).toBe('folder');
      });

      it('creates file inside folder', () => {
        const folder = fs.createFolder('Folder', null);
        const file = fs.createFile('test.txt', 'content', folder.id);

        expect(file.parentId).toBe(folder.id);

        const children = fs.getChildren(folder.id);
        expect(children).toHaveLength(1);
        expect(children[0].id).toBe(file.id);
      });

      it('creates nested folder structure', () => {
        const root = fs.createFolder('Root', null);
        const child = fs.createFolder('Child', root.id);
        const grandchild = fs.createFolder('Grandchild', child.id);

        expect(grandchild.parentId).toBe(child.id);
        expect(fs.getChildren(child.id)).toHaveLength(1);
      });

      it('generates unique IDs for each node', () => {
        const file1 = fs.createFile('file1.txt', 'content', null);
        const file2 = fs.createFile('file2.txt', 'content', null);
        const folder = fs.createFolder('Folder', null);

        expect(file1.id).not.toBe(file2.id);
        expect(file1.id).not.toBe(folder.id);
        expect(file2.id).not.toBe(folder.id);
      });
    });

    describe('Node Retrieval', () => {
      it('gets node by id', () => {
        const file = fs.createFile('test.txt', 'content', null);
        const retrieved = fs.getNode(file.id);

        expect(retrieved).toBeDefined();
        expect(retrieved?.id).toBe(file.id);
        expect(retrieved?.name).toBe('test.txt');
      });

      it('returns undefined for non-existent id', () => {
        const result = fs.getNode('non-existent-id');

        expect(result).toBeUndefined();
      });

      it('gets children of folder', () => {
        const folder = fs.createFolder('Folder', null);
        const file1 = fs.createFile('file1.txt', 'content1', folder.id);
        const file2 = fs.createFile('file2.txt', 'content2', folder.id);

        const children = fs.getChildren(folder.id);

        expect(children).toHaveLength(2);
        expect(children.map(c => c.id)).toEqual(expect.arrayContaining([file1.id, file2.id]));
      });

      it('returns empty array for folder without children', () => {
        const folder = fs.createFolder('Empty', null);
        const children = fs.getChildren(folder.id);

        expect(children).toEqual([]);
      });

      it('gets root nodes', () => {
        const file1 = fs.createFile('file1.txt', 'content', null);
        const file2 = fs.createFile('file2.txt', 'content', null);
        const folder = fs.createFolder('Folder', null);

        const roots = fs.getRootNodes();

        expect(roots).toHaveLength(3);
        expect(roots.map(n => n.id)).toEqual(
          expect.arrayContaining([file1.id, file2.id, folder.id]),
        );
      });

      it('does not include nested nodes in root nodes', () => {
        const folder = fs.createFolder('Folder', null);
        fs.createFile('nested.txt', 'content', folder.id);

        const roots = fs.getRootNodes();

        expect(roots).toHaveLength(1);
        expect(roots[0].id).toBe(folder.id);
      });

      it('gets all nodes including nested', () => {
        const folder = fs.createFolder('Folder', null);
        void fs.createFile('file1.txt', 'content', null);
        void fs.createFile('file2.txt', 'content', folder.id);

        const all = fs.getAllNodes();

        expect(all).toHaveLength(3);
      });
    });

    describe('Node Modification', () => {
      it('updates file content', () => {
        const file = fs.createFile('test.txt', 'original', null);
        const updated = fs.updateFile(file.id, 'new content');

        expect(updated.content).toBe('new content');
        expect(updated.id).toBe(file.id);

        const retrieved = fs.getNode(file.id) as FileNode;
        expect(retrieved.content).toBe('new content');
      });

      it('throws when updating non-existent file', () => {
        expect(() => fs.updateFile('non-existent', 'content')).toThrow();
      });

      it('moves file between folders', () => {
        const folder1 = fs.createFolder('Folder1', null);
        const folder2 = fs.createFolder('Folder2', null);
        const file = fs.createFile('test.txt', 'content', folder1.id);

        fs.move(file.id, folder2.id);

        expect(fs.getChildren(folder1.id)).toHaveLength(0);
        expect(fs.getChildren(folder2.id)).toHaveLength(1);
        expect(fs.getChildren(folder2.id)[0].id).toBe(file.id);
      });

      it('moves file to root', () => {
        const folder = fs.createFolder('Folder', null);
        const file = fs.createFile('test.txt', 'content', folder.id);

        fs.move(file.id, null);

        expect(fs.getChildren(folder.id)).toHaveLength(0);
        const roots = fs.getRootNodes();
        expect(roots.map(n => n.id)).toContain(file.id);
      });

      it('moves folder with children', () => {
        const parent = fs.createFolder('Parent', null);
        const child = fs.createFolder('Child', parent.id);
        const file = fs.createFile('file.txt', 'content', child.id);

        const newParent = fs.createFolder('NewParent', null);
        fs.move(parent.id, newParent.id);

        const newParentChildren = fs.getChildren(newParent.id);
        expect(newParentChildren).toHaveLength(1);
        expect(newParentChildren[0].id).toBe(parent.id);

        const childChildren = fs.getChildren(child.id);
        expect(childChildren).toHaveLength(1);
        expect(childChildren[0].id).toBe(file.id);
      });
    });

    describe('Node Deletion', () => {
      it('deletes file', () => {
        const file = fs.createFile('test.txt', 'content', null);

        fs.delete(file.id);

        expect(fs.getNode(file.id)).toBeUndefined();
      });

      it('deletes folder recursively', () => {
        const folder = fs.createFolder('Folder', null);
        fs.createFile('file1.txt', 'content', folder.id);
        fs.createFile('file2.txt', 'content', folder.id);

        fs.delete(folder.id);

        expect(fs.getNode(folder.id)).toBeUndefined();
        expect(fs.getAllNodes()).toHaveLength(0);
      });

      it('deletes deeply nested structure', () => {
        const root = fs.createFolder('Root', null);
        const child = fs.createFolder('Child', root.id);
        const grandchild = fs.createFolder('Grandchild', child.id);
        fs.createFile('file.txt', 'content', grandchild.id);

        fs.delete(root.id);

        expect(fs.getAllNodes()).toHaveLength(0);
      });

      it('does not affect siblings when deleting', () => {
        const folder1 = fs.createFolder('Folder1', null);
        const folder2 = fs.createFolder('Folder2', null);

        fs.delete(folder1.id);

        expect(fs.getNode(folder1.id)).toBeUndefined();
        expect(fs.getNode(folder2.id)).toBeDefined();
      });
    });

    describe('Root Level Operations', () => {
      it('can have multiple root files', () => {
        fs.createFile('file1.txt', 'content1', null);
        fs.createFile('file2.txt', 'content2', null);
        fs.createFile('file3.txt', 'content3', null);

        const roots = fs.getRootNodes();
        expect(roots).toHaveLength(3);
      });

      it('can have mix of files and folders at root', () => {
        fs.createFile('file.txt', 'content', null);
        fs.createFolder('Folder', null);

        const roots = fs.getRootNodes();
        expect(roots).toHaveLength(2);
      });
    });

    describe('Edge Cases', () => {
      it('handles file with empty content', () => {
        const file = fs.createFile('empty.txt', '', null);

        expect(file.content).toBe('');

        const updated = fs.updateFile(file.id, '');
        expect(updated.content).toBe('');
      });

      it('handles file with long content', () => {
        const longContent = 'x'.repeat(10000);
        const file = fs.createFile('long.txt', longContent, null);

        expect(file.content).toBe(longContent);

        const retrieved = fs.getNode(file.id) as FileNode;
        expect(retrieved.content).toBe(longContent);
      });

      it('handles special characters in name', () => {
        const file = fs.createFile('file with spaces.txt', 'content', null);
        expect(file.name).toBe('file with spaces.txt');

        const folder = fs.createFolder('folder-with-dashes', null);
        expect(folder.name).toBe('folder-with-dashes');
      });

      it('handles unicode in name', () => {
        const file = fs.createFile('file-中文-😀.txt', 'content', null);
        expect(file.name).toBe('file-中文-😀.txt');
      });
    });

    // Tests opcionales según implementación
    if (!options.skipClear) {
      describe('clear()', () => {
        it('clears all nodes', async () => {
          fs.createFile('file1.txt', 'content', null);
          fs.createFile('file2.txt', 'content', null);
          fs.createFolder('Folder', null);

          await fs.clear?.();

          expect(fs.getAllNodes()).toHaveLength(0);
          expect(fs.getRootNodes()).toHaveLength(0);
        });

        it('allows creating nodes after clear', async () => {
          fs.createFile('file.txt', 'content', null);
          await fs.clear?.();

          const file = fs.createFile('new.txt', 'new content', null);
          expect(file.name).toBe('new.txt');
          expect(fs.getAllNodes()).toHaveLength(1);
        });
      });
    }

    if (!options.skipAsync) {
      describe('async operations', () => {
        it('initialize() is idempotent', async () => {
          if (!fs.initialize) {
            expect(true).toBe(true);
            return;
          }

          await fs.initialize();
          await fs.initialize();

          expect(true).toBe(true);
        });

        it('isReady() returns true after initialize', async () => {
          if (!fs.isReady) {
            expect(true).toBe(true);
            return;
          }

          if (fs.initialize) {
            await fs.initialize();
          }

          expect(fs.isReady()).toBe(true);
        });
      });
    }

    if (!options.skipManifest) {
      describe('manifest operations', () => {
        it('getManifestSha returns null initially', async () => {
          const sha = await fs.getManifestSha();
          expect(sha).toBeNull();
        });

        it('saveManifestSha stores the sha', async () => {
          await fs.saveManifestSha('test-sha-123');

          const sha = await fs.getManifestSha();
          expect(sha).toBe('test-sha-123');
        });
      });
    }
  });
}
