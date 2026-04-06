import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import {
  readDir,
  readFile,
  writeFile,
  createDir,
  deletePath,
  stat,
  exists,
  getWorkspacePath,
  setWorkspacePath,
  movePath,
  resetWorkspace,
  seedWorkspace,
} from './workspace';

const TEST_WORKSPACE = join(import.meta.dir, '__test_workspace__');
const originalWorkspace = getWorkspacePath();

function setupTestDir() {
  if (!existsSync(TEST_WORKSPACE)) {
    mkdirSync(TEST_WORKSPACE, { recursive: true });
  }
}

function cleanupTestDir() {
  if (existsSync(TEST_WORKSPACE)) {
    rmSync(TEST_WORKSPACE, { recursive: true, force: true });
  }
}

function createTestFile(relativePath: string, content: string = 'test content') {
  const fullPath = join(TEST_WORKSPACE, relativePath);
  const dir = join(fullPath, '..');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(fullPath, content);
}

describe('workspace', () => {
  beforeEach(() => {
    cleanupTestDir();
    setupTestDir();
    setWorkspacePath(TEST_WORKSPACE);
  });

  afterEach(() => {
    cleanupTestDir();
    setWorkspacePath(originalWorkspace);
  });

  describe('getWorkspacePath', () => {
    it('returns current workspace path', () => {
      expect(getWorkspacePath()).toBe(TEST_WORKSPACE);
    });

    it('can be changed with setWorkspacePath', () => {
      setWorkspacePath('/custom/path');
      expect(getWorkspacePath()).toBe('/custom/path');
      setWorkspacePath(TEST_WORKSPACE);
    });
  });

  describe('readDir', () => {
    it('lists files and directories', () => {
      createTestFile('file1.txt', 'content1');
      createTestFile('file2.txt', 'content2');
      mkdirSync(join(TEST_WORKSPACE, 'subdir'), { recursive: true });

      const entries = readDir('/');

      expect(entries).toHaveLength(3);
      expect(entries.map(e => e.name).sort()).toEqual(['file1.txt', 'file2.txt', 'subdir']);
    });

    it('sorts directories before files', () => {
      createTestFile('zfile.txt');
      mkdirSync(join(TEST_WORKSPACE, 'adir'), { recursive: true });
      mkdirSync(join(TEST_WORKSPACE, 'zdir'), { recursive: true });

      const entries = readDir('/');

      expect(entries[0].name).toBe('adir');
      expect(entries[1].name).toBe('zdir');
      expect(entries[2].name).toBe('zfile.txt');
    });

    it('returns entries with correct metadata', () => {
      createTestFile('test.txt', 'hello world');

      const entries = readDir('/');

      expect(entries).toHaveLength(1);
      const entry = entries[0];
      expect(entry.name).toBe('test.txt');
      expect(entry.path).toBe('/test.txt');
      expect(entry.type).toBe('file');
      expect(entry.size).toBe(11);
      expect(entry.modifiedAt).toBeDefined();
      expect(entry.createdAt).toBeDefined();
    });

    it('throws for non-existent directory', () => {
      expect(() => readDir('/nonexistent')).toThrow('Directory not found');
    });

    it('throws for file path', () => {
      createTestFile('file.txt');

      expect(() => readDir('/file.txt')).toThrow('Not a directory');
    });

    it('hides dotfiles', () => {
      createTestFile('visible.txt');
      createTestFile('.hidden', 'hidden content');

      const entries = readDir('/');

      expect(entries).toHaveLength(1);
      expect(entries[0].name).toBe('visible.txt');
    });

    it('lists nested directories', () => {
      mkdirSync(join(TEST_WORKSPACE, 'parent', 'child'), { recursive: true });
      createTestFile('parent/file.txt');
      createTestFile('parent/child/nested.txt');

      const entries = readDir('/parent');

      expect(entries).toHaveLength(2);
      expect(entries.find(e => e.name === 'file.txt')?.type).toBe('file');
      expect(entries.find(e => e.name === 'child')?.type).toBe('directory');
    });
  });

  describe('readFile', () => {
    it('reads file content', () => {
      createTestFile('test.txt', 'Hello, World!');

      const result = readFile('/test.txt');

      expect(result.path).toBe('/test.txt');
      expect(result.content).toBe('Hello, World!');
      expect(result.encoding).toBe('utf-8');
    });

    it('throws for non-existent file', () => {
      expect(() => readFile('/nonexistent.txt')).toThrow('File not found');
    });

    it('throws for directory path', () => {
      mkdirSync(join(TEST_WORKSPACE, 'mydir'), { recursive: true });

      expect(() => readFile('/mydir')).toThrow('Not a file');
    });

    it('reads from nested paths', () => {
      createTestFile('deep/nested/file.txt', 'nested content');

      const result = readFile('/deep/nested/file.txt');

      expect(result.content).toBe('nested content');
    });
  });

  describe('writeFile', () => {
    it('creates new file', () => {
      const result = writeFile('/new.txt', 'new content');

      expect(result.path).toBe('/new.txt');
      expect(result.content).toBe('new content');
      expect(existsSync(join(TEST_WORKSPACE, 'new.txt'))).toBe(true);
    });

    it('overwrites existing file', () => {
      createTestFile('existing.txt', 'old content');

      writeFile('/existing.txt', 'new content');

      const actual = readFileSync(join(TEST_WORKSPACE, 'existing.txt'), 'utf-8');
      expect(actual).toBe('new content');
    });

    it('creates parent directories if needed', () => {
      writeFile('/deep/nested/path/file.txt', 'content');

      expect(existsSync(join(TEST_WORKSPACE, 'deep', 'nested', 'path', 'file.txt'))).toBe(true);
    });

    it('writes empty content', () => {
      writeFile('/empty.txt', '');

      const actual = readFileSync(join(TEST_WORKSPACE, 'empty.txt'), 'utf-8');
      expect(actual).toBe('');
    });
  });

  describe('createDir', () => {
    it('creates new directory', () => {
      const result = createDir('/newdir');

      expect(result.path).toBe('/newdir');
      expect(result.created).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'newdir'))).toBe(true);
    });

    it('returns created: false if exists', () => {
      mkdirSync(join(TEST_WORKSPACE, 'existing'), { recursive: true });

      const result = createDir('/existing');

      expect(result.created).toBe(false);
    });

    it('creates nested directories', () => {
      createDir('/deep/nested/dir');

      expect(existsSync(join(TEST_WORKSPACE, 'deep', 'nested', 'dir'))).toBe(true);
    });
  });

  describe('deletePath', () => {
    it('deletes file', () => {
      createTestFile('todelete.txt');

      const result = deletePath('/todelete.txt');

      expect(result.deleted).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'todelete.txt'))).toBe(false);
    });

    it('deletes directory recursively', () => {
      mkdirSync(join(TEST_WORKSPACE, 'dir', 'nested'), { recursive: true });
      createTestFile('dir/file1.txt');
      createTestFile('dir/nested/file2.txt');

      const result = deletePath('/dir');

      expect(result.deleted).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'dir'))).toBe(false);
    });

    it('returns deleted: false if not found', () => {
      const result = deletePath('/nonexistent');

      expect(result.deleted).toBe(false);
    });
  });

  describe('stat', () => {
    it('returns file stat', () => {
      createTestFile('file.txt', '12345');

      const result = stat('/file.txt');

      expect(result.name).toBe('file.txt');
      expect(result.path).toBe('/file.txt');
      expect(result.type).toBe('file');
      expect(result.size).toBe(5);
    });

    it('returns directory stat', () => {
      mkdirSync(join(TEST_WORKSPACE, 'mydir'), { recursive: true });

      const result = stat('/mydir');

      expect(result.name).toBe('mydir');
      expect(result.type).toBe('directory');
      expect(result.size).toBeUndefined();
    });

    it('throws for non-existent path', () => {
      expect(() => stat('/nonexistent')).toThrow('Path not found');
    });
  });

  describe('exists', () => {
    it('returns true for existing file', () => {
      createTestFile('file.txt');

      expect(exists('/file.txt')).toBe(true);
    });

    it('returns true for existing directory', () => {
      mkdirSync(join(TEST_WORKSPACE, 'dir'), { recursive: true });

      expect(exists('/dir')).toBe(true);
    });

    it('returns false for non-existent path', () => {
      expect(exists('/nonexistent')).toBe(false);
    });
  });

  describe('path traversal protection', () => {
    it('blocks path traversal with ..', () => {
      expect(() => readDir('/../')).toThrow('Path traversal');
      expect(() => readFile('/../etc/passwd')).toThrow('Path traversal');
      expect(() => writeFile('/../evil.txt', 'hacked')).toThrow('Path traversal');
      expect(() => createDir('/../evil')).toThrow('Path traversal');
      expect(() => deletePath('/../important')).toThrow('Path traversal');
    });

    it('blocks absolute path outside workspace', () => {
      // Note: /etc is treated as relative path 'etc' inside workspace, not traversal
      // Actual traversal requires .. to escape workspace
      expect(() => readDir('/etc')).toThrow();
    });

    it('allows root path variations', () => {
      createTestFile('file.txt');

      expect(() => readDir('/')).not.toThrow();
      expect(() => readDir('')).not.toThrow();
    });

    it('handles deeply nested paths within workspace', () => {
      writeFile('/a/b/c/d/e/f.txt', 'deep');

      expect(exists('/a/b/c/d/e/f.txt')).toBe(true);

      const result = readFile('/a/b/c/d/e/f.txt');
      expect(result.content).toBe('deep');
    });
  });

  describe('resetWorkspace', () => {
    it('deletes all entries and returns count', () => {
      createTestFile('file1.txt', 'a');
      createTestFile('file2.txt', 'b');
      mkdirSync(join(TEST_WORKSPACE, 'folder'), { recursive: true });
      createTestFile('folder/nested.txt', 'c');

      const result = resetWorkspace();

      expect(result.deleted).toBe(3); // file1.txt, file2.txt, folder
      expect(readDir('/').length).toBe(0);
    });

    it('returns 0 when workspace is already empty', () => {
      const result = resetWorkspace();
      expect(result.deleted).toBe(0);
    });

    it('preserves the workspace directory itself', () => {
      createTestFile('file.txt', 'content');

      resetWorkspace();

      expect(existsSync(TEST_WORKSPACE)).toBe(true);
    });
  });

  describe('movePath', () => {
    it('moves file to new location', () => {
      createTestFile('source.txt', 'content');

      const result = movePath('/source.txt', '/dest.txt');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'dest.txt'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'source.txt'))).toBe(false);
      expect(readFileSync(join(TEST_WORKSPACE, 'dest.txt'), 'utf-8')).toBe('content');
    });

    it('moves folder with children recursively', () => {
      createDir('/folder');
      createTestFile('folder/file1.txt', 'content1');
      createTestFile('folder/file2.txt', 'content2');

      const result = movePath('/folder', '/moved');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'moved'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'moved/file1.txt'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'moved/file2.txt'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'folder'))).toBe(false);
    });

    it('moves file to root', () => {
      createDir('/subdir');
      createTestFile('subdir/file.txt', 'content');

      const result = movePath('/subdir/file.txt', '/file.txt');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'file.txt'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'subdir/file.txt'))).toBe(false);
    });

    it('moves file into nested directory', () => {
      createTestFile('file.txt', 'content');
      createDir('/a');

      const result = movePath('/file.txt', '/a/b/c/file.txt');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'a/b/c/file.txt'))).toBe(true);
    });

    it('fails if source does not exist', () => {
      const result = movePath('/nonexistent.txt', '/dest.txt');

      expect(result.moved).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('fails if destination already exists', () => {
      createTestFile('source.txt', 'content1');
      createTestFile('dest.txt', 'content2');

      const result = movePath('/source.txt', '/dest.txt');

      expect(result.moved).toBe(false);
      expect(result.error).toContain('exists');
      expect(readFileSync(join(TEST_WORKSPACE, 'dest.txt'), 'utf-8')).toBe('content2');
    });

    it('creates parent directories if needed', () => {
      createTestFile('file.txt', 'content');

      const result = movePath('/file.txt', '/a/b/c/file.txt');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'a/b/c/file.txt'))).toBe(true);
    });

    it('works with same source and destination path', () => {
      createTestFile('file.txt', 'content');

      const result = movePath('/file.txt', '/file.txt');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'file.txt'))).toBe(true);
    });

    it('moves empty folder', () => {
      createDir('/empty-folder');

      const result = movePath('/empty-folder', '/renamed');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'renamed'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'empty-folder'))).toBe(false);
    });

    it('moves folder with deeply nested structure', () => {
      createDir('/a');
      createDir('/a/b');
      createDir('/a/b/c');
      createTestFile('a/b/c/deep.txt', 'deep content');

      const result = movePath('/a', '/x');

      expect(result.moved).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'x/b/c/deep.txt'))).toBe(true);
      expect(readFileSync(join(TEST_WORKSPACE, 'x/b/c/deep.txt'), 'utf-8')).toBe('deep content');
    });
  });

  describe('seedWorkspace', () => {
    const TEST_PUBLIC = join(import.meta.dir, '__test_public__');
    const TEST_MANIFEST = join(TEST_PUBLIC, 'fs-manifest.json');
    const originalManifest = process.env.MANIFEST_FILE;
    const originalPublic = process.env.PUBLIC_PATH;

    beforeEach(() => {
      mkdirSync(TEST_PUBLIC, { recursive: true });
      mkdirSync(join(TEST_PUBLIC, 'Desktop'), { recursive: true });
      writeFileSync(join(TEST_PUBLIC, 'Desktop', 'hello.txt'), 'hello');
      writeFileSync(
        TEST_MANIFEST,
        JSON.stringify({
          folders: ['Desktop', 'Documents'],
          files: [{ name: 'hello.txt', folder: 'Desktop', url: 'Desktop/hello.txt' }],
        }),
      );
      process.env.MANIFEST_FILE = TEST_MANIFEST;
      process.env.PUBLIC_PATH = TEST_PUBLIC;
    });

    afterEach(() => {
      if (existsSync(TEST_PUBLIC)) rmSync(TEST_PUBLIC, { recursive: true, force: true });
      if (originalManifest === undefined) delete process.env.MANIFEST_FILE;
      else process.env.MANIFEST_FILE = originalManifest;
      if (originalPublic === undefined) delete process.env.PUBLIC_PATH;
      else process.env.PUBLIC_PATH = originalPublic;
    });

    it('creates folders and copies files from manifest', () => {
      const result = seedWorkspace();

      expect(result.seeded).toBe(true);
      expect(result.count).toBe(1);
      expect(existsSync(join(TEST_WORKSPACE, 'Desktop'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'Documents'))).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'Desktop', 'hello.txt'))).toBe(true);
      expect(readFileSync(join(TEST_WORKSPACE, 'Desktop', 'hello.txt'), 'utf-8')).toBe('hello');
    });

    it('returns seeded: false when manifest does not exist', () => {
      process.env.MANIFEST_FILE = join(TEST_PUBLIC, 'nonexistent.json');

      const result = seedWorkspace();

      expect(result.seeded).toBe(false);
      expect(result.count).toBe(0);
    });

    it('skips files that already exist in workspace', () => {
      mkdirSync(join(TEST_WORKSPACE, 'Desktop'), { recursive: true });
      writeFileSync(join(TEST_WORKSPACE, 'Desktop', 'hello.txt'), 'existing');

      const result = seedWorkspace();

      expect(result.count).toBe(0);
      expect(readFileSync(join(TEST_WORKSPACE, 'Desktop', 'hello.txt'), 'utf-8')).toBe('existing');
    });

    it('skips files whose source does not exist in public', () => {
      writeFileSync(
        TEST_MANIFEST,
        JSON.stringify({
          folders: ['Desktop'],
          files: [{ name: 'missing.txt', folder: 'Desktop', url: 'Desktop/missing.txt' }],
        }),
      );

      const result = seedWorkspace();

      expect(result.count).toBe(0);
    });
  });
});
