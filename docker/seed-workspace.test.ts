import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { $ } from 'bun';
import { mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';

const TEST_DIR = '/tmp/seed-test-' + Date.now();
const TEST_PUBLIC = join(TEST_DIR, 'public');
const TEST_MANIFEST = join(TEST_PUBLIC, 'fs-manifest.json');

const SEED_SCRIPT = import.meta.dir + '/seed-workspace.sh';

describe('seed-workspace.sh', () => {
  beforeEach(() => {
    rmSync(TEST_DIR, { recursive: true, force: true });
    mkdirSync(join(TEST_DIR, 'workspace'), { recursive: true });
    mkdirSync(join(TEST_PUBLIC, 'Desktop'), { recursive: true });
    mkdirSync(join(TEST_PUBLIC, 'Documents'), { recursive: true });
    mkdirSync(join(TEST_PUBLIC, 'Images'), { recursive: true });
    writeFileSync(
      TEST_MANIFEST,
      JSON.stringify({
        sha: '',
        folders: ['Desktop', 'Documents', 'Images'],
        files: [
          {
            name: 'test.txt',
            folder: 'Desktop',
            mimeType: 'text/plain',
            url: 'Desktop/test.txt',
          },
          {
            name: 'note.md',
            folder: 'Documents',
            mimeType: 'text/markdown',
            url: 'Documents/note.md',
          },
          {
            name: 'image.png',
            folder: 'Images',
            mimeType: 'image/png',
            url: 'Images/image.png',
          },
        ],
      }),
    );
    writeFileSync(join(TEST_PUBLIC, 'Desktop', 'test.txt'), 'test content');
    writeFileSync(join(TEST_PUBLIC, 'Documents', 'note.md'), '# Note');
    writeFileSync(join(TEST_PUBLIC, 'Images', 'image.png'), 'fake png');
  });

  afterEach(() => {
    rmSync(TEST_DIR, { recursive: true, force: true });
  });

  describe('folder creation', () => {
    it('creates folders when workspace is empty', async () => {
      const testWorkspace = join(TEST_DIR, 'workspace');
      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(existsSync(join(testWorkspace, 'Desktop'))).toBe(true);
      expect(existsSync(join(testWorkspace, 'Documents'))).toBe(true);
      expect(existsSync(join(testWorkspace, 'Images'))).toBe(true);
    });

    it('skips seed when workspace has content', async () => {
      const testWorkspace = join(TEST_DIR, 'workspace');
      writeFileSync(join(testWorkspace, 'existing.txt'), 'existing');

      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(existsSync(join(testWorkspace, 'Desktop', 'test.txt'))).toBe(false);
      expect(existsSync(join(testWorkspace, 'existing.txt'))).toBe(true);
    });
  });

  describe('file seeding', () => {
    it('copies files from manifest when workspace path is /app/workspace', async () => {
      const testWorkspace = join(TEST_DIR, 'app', 'workspace');
      mkdirSync(testWorkspace, { recursive: true });

      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(existsSync(join(testWorkspace, 'Desktop', 'test.txt'))).toBe(true);
      expect(existsSync(join(testWorkspace, 'Documents', 'note.md'))).toBe(true);
      expect(existsSync(join(testWorkspace, 'Images', 'image.png'))).toBe(true);
    });

    it('preserves file content', async () => {
      const testWorkspace = join(TEST_DIR, 'app', 'workspace');
      mkdirSync(testWorkspace, { recursive: true });

      await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      const content = readFileSync(join(testWorkspace, 'Desktop', 'test.txt'), 'utf-8');
      expect(content).toBe('test content');
    });

    it('skips missing files with warning', async () => {
      const testWorkspace = join(TEST_DIR, 'app', 'workspace');
      mkdirSync(testWorkspace, { recursive: true });
      rmSync(join(TEST_PUBLIC, 'Desktop', 'test.txt'), { force: true });

      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(result.stdout.includes('Seeded 2 files')).toBe(true);
      expect(existsSync(join(testWorkspace, 'Documents', 'note.md'))).toBe(true);
    });
  });

  describe('custom workspace path', () => {
    it('only creates folders for custom WORKSPACE_PATH', async () => {
      const customWorkspace = join(TEST_DIR, 'custom-workspace');

      const result =
        await $`WORKSPACE_PATH=${customWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(existsSync(join(customWorkspace, 'Desktop'))).toBe(true);
      expect(existsSync(join(customWorkspace, 'Documents'))).toBe(true);
      expect(existsSync(join(customWorkspace, 'Desktop', 'test.txt'))).toBe(false);
    });

    it('creates default folders even with custom path', async () => {
      const customWorkspace = join(TEST_DIR, 'custom-workspace2');

      await $`WORKSPACE_PATH=${customWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(existsSync(join(customWorkspace, 'Desktop'))).toBe(true);
      expect(existsSync(join(customWorkspace, 'Documents'))).toBe(true);
      expect(existsSync(join(customWorkspace, 'Images'))).toBe(true);
      expect(existsSync(join(customWorkspace, 'Games'))).toBe(true);
    });
  });

  describe('error handling', () => {
    it('handles missing manifest gracefully', async () => {
      const testWorkspace = join(TEST_DIR, 'app', 'workspace');
      mkdirSync(testWorkspace, { recursive: true });
      const missingManifest = join(TEST_DIR, 'missing-manifest.json');

      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${missingManifest} sh ${SEED_SCRIPT}`.nothrow();

      expect(result.exitCode).toBe(1);
    });

    it('seeds files to empty /app/workspace', async () => {
      const testWorkspace = join(TEST_DIR, 'app', 'workspace');
      rmSync(testWorkspace, { recursive: true, force: true });
      mkdirSync(testWorkspace, { recursive: true });

      const result =
        await $`WORKSPACE_PATH=${testWorkspace} PUBLIC_PATH=${TEST_PUBLIC} MANIFEST_FILE=${TEST_MANIFEST} sh ${SEED_SCRIPT}`;

      expect(result.exitCode).toBe(0);
      expect(result.stdout.includes('Seeded 3 files')).toBe(true);
    });
  });
});
