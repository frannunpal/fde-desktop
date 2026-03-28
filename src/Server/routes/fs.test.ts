import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { handleFSRequest } from './fs';
import { setWorkspacePath, getWorkspacePath } from '../workspace';
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const TEST_WORKSPACE = join(import.meta.dir, '__test_fs_workspace__');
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

function createTestFile(relativePath: string, content: string = 'test') {
  const fullPath = join(TEST_WORKSPACE, relativePath);
  const dir = join(fullPath, '..');
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(fullPath, content);
}

function makeRequest(method: string, path: string = '/', action?: string, body?: object): Request {
  const url = new URL('http://localhost/api/fs');
  url.searchParams.set('path', path);
  if (action) {
    url.searchParams.set('action', action);
  }

  return new Request(url.toString(), {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function getResponseBody(response: Response): Promise<unknown> {
  return await response.json();
}

describe('fs routes', () => {
  beforeEach(() => {
    cleanupTestDir();
    setupTestDir();
    setWorkspacePath(TEST_WORKSPACE);
  });

  afterEach(() => {
    cleanupTestDir();
    setWorkspacePath(originalWorkspace);
  });

  describe('GET requests', () => {
    describe('readdir action', () => {
      it('lists directory contents', async () => {
        createTestFile('file1.txt', 'content1');
        createTestFile('file2.txt', 'content2');
        mkdirSync(join(TEST_WORKSPACE, 'subdir'), { recursive: true });

        const response = await handleFSRequest(makeRequest('GET', '/', 'readdir'));
        const body = (await getResponseBody(response)) as Array<{
          name: string;
          type: string;
        }>;

        expect(response.status).toBe(200);
        expect(body).toHaveLength(3);
        expect(body.map(e => e.name).sort()).toEqual(['file1.txt', 'file2.txt', 'subdir']);
      });

      it('returns empty array for empty directory', async () => {
        const response = await handleFSRequest(makeRequest('GET', '/', 'readdir'));
        const body = (await getResponseBody(response)) as unknown[];

        expect(response.status).toBe(200);
        expect(body).toHaveLength(0);
      });

      it('returns 404 for non-existent directory', async () => {
        const response = await handleFSRequest(makeRequest('GET', '/nonexistent', 'readdir'));
        const body = (await getResponseBody(response)) as { error: string };

        expect(response.status).toBe(404);
        expect(body.error).toContain('Directory not found');
      });
    });

    describe('read action', () => {
      it('reads file content', async () => {
        createTestFile('test.txt', 'Hello, World!');

        const response = await handleFSRequest(makeRequest('GET', '/test.txt', 'read'));
        const body = (await getResponseBody(response)) as { content: string };

        expect(response.status).toBe(200);
        expect(body.content).toBe('Hello, World!');
      });

      it('returns 404 for non-existent file', async () => {
        const response = await handleFSRequest(makeRequest('GET', '/missing.txt', 'read'));
        const body = (await getResponseBody(response)) as { error: string };

        expect(response.status).toBe(404);
        expect(body.error).toContain('File not found');
      });
    });

    describe('stat action', () => {
      it('returns file metadata', async () => {
        createTestFile('file.txt', '12345');

        const response = await handleFSRequest(makeRequest('GET', '/file.txt', 'stat'));
        const body = (await getResponseBody(response)) as {
          name: string;
          type: string;
          size: number;
        };

        expect(response.status).toBe(200);
        expect(body.name).toBe('file.txt');
        expect(body.type).toBe('file');
        expect(body.size).toBe(5);
      });

      it('returns directory metadata', async () => {
        mkdirSync(join(TEST_WORKSPACE, 'mydir'), { recursive: true });

        const response = await handleFSRequest(makeRequest('GET', '/mydir', 'stat'));
        const body = (await getResponseBody(response)) as { type: string };

        expect(response.status).toBe(200);
        expect(body.type).toBe('directory');
      });
    });

    describe('exists action', () => {
      it('returns true for existing path', async () => {
        createTestFile('exists.txt');

        const response = await handleFSRequest(makeRequest('GET', '/exists.txt', 'exists'));
        const body = (await getResponseBody(response)) as { exists: boolean };

        expect(response.status).toBe(200);
        expect(body.exists).toBe(true);
      });

      it('returns false for non-existent path', async () => {
        const response = await handleFSRequest(makeRequest('GET', '/missing.txt', 'exists'));
        const body = (await getResponseBody(response)) as { exists: boolean };

        expect(response.status).toBe(200);
        expect(body.exists).toBe(false);
      });
    });

    it('returns 400 for invalid action', async () => {
      const response = await handleFSRequest(makeRequest('GET', '/', 'invalid'));
      const body = (await getResponseBody(response)) as { error: string };

      expect(response.status).toBe(400);
      expect(body.error).toContain('Invalid action');
    });
  });

  describe('POST requests', () => {
    it('creates file with content', async () => {
      const response = await handleFSRequest(
        makeRequest('POST', '/', undefined, { path: '/new.txt', content: 'new content' }),
      );
      const body = (await getResponseBody(response)) as { path: string; content: string };

      expect(response.status).toBe(200);
      expect(body.path).toBe('/new.txt');
      expect(body.content).toBe('new content');
    });

    it('creates parent directories', async () => {
      const response = await handleFSRequest(
        makeRequest('POST', '/', undefined, {
          path: '/deep/nested/file.txt',
          content: 'nested',
        }),
      );

      expect(response.status).toBe(200);
      expect(existsSync(join(TEST_WORKSPACE, 'deep', 'nested', 'file.txt'))).toBe(true);
    });

    it('returns 400 when path is missing', async () => {
      const response = await handleFSRequest(
        makeRequest('POST', '/', undefined, { content: 'no path' }),
      );
      const body = (await getResponseBody(response)) as { error: string };

      expect(response.status).toBe(400);
      expect(body.error).toContain('Missing "path"');
    });

    it('writes empty content when content is missing', async () => {
      const response = await handleFSRequest(
        makeRequest('POST', '/', undefined, { path: '/empty.txt' }),
      );
      const body = (await getResponseBody(response)) as { content: string };

      expect(response.status).toBe(200);
      expect(body.content).toBe('');
    });
  });

  describe('PUT requests', () => {
    it('creates directory', async () => {
      const response = await handleFSRequest(
        makeRequest('PUT', '/', undefined, { path: '/newdir' }),
      );
      const body = (await getResponseBody(response)) as { path: string; created: boolean };

      expect(response.status).toBe(200);
      expect(body.created).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'newdir'))).toBe(true);
    });

    it('returns created: false for existing directory', async () => {
      mkdirSync(join(TEST_WORKSPACE, 'existing'), { recursive: true });

      const response = await handleFSRequest(
        makeRequest('PUT', '/', undefined, { path: '/existing' }),
      );
      const body = (await getResponseBody(response)) as { created: boolean };

      expect(response.status).toBe(200);
      expect(body.created).toBe(false);
    });

    it('creates nested directories', async () => {
      const response = await handleFSRequest(
        makeRequest('PUT', '/', undefined, { path: '/deep/nested/dir' }),
      );

      expect(response.status).toBe(200);
      expect(existsSync(join(TEST_WORKSPACE, 'deep', 'nested', 'dir'))).toBe(true);
    });
  });

  describe('DELETE requests', () => {
    it('deletes file', async () => {
      createTestFile('delete.txt');

      const response = await handleFSRequest(makeRequest('DELETE', '/delete.txt'));
      const body = (await getResponseBody(response)) as { deleted: boolean };

      expect(response.status).toBe(200);
      expect(body.deleted).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'delete.txt'))).toBe(false);
    });

    it('deletes directory recursively', async () => {
      mkdirSync(join(TEST_WORKSPACE, 'dir', 'nested'), { recursive: true });
      createTestFile('dir/file.txt');

      const response = await handleFSRequest(makeRequest('DELETE', '/dir'));
      const body = (await getResponseBody(response)) as { deleted: boolean };

      expect(response.status).toBe(200);
      expect(body.deleted).toBe(true);
      expect(existsSync(join(TEST_WORKSPACE, 'dir'))).toBe(false);
    });

    it('returns deleted: false for non-existent path', async () => {
      const response = await handleFSRequest(makeRequest('DELETE', '/nonexistent'));
      const body = (await getResponseBody(response)) as { deleted: boolean };

      expect(response.status).toBe(200);
      expect(body.deleted).toBe(false);
    });
  });

  describe('method handling', () => {
    it('returns 405 for unsupported method', async () => {
      const response = await handleFSRequest(makeRequest('PATCH', '/', 'readdir'));
      const body = (await getResponseBody(response)) as { error: string };

      expect(response.status).toBe(405);
      expect(body.error).toContain('Method not allowed');
    });
  });

  describe('path handling', () => {
    it('uses default path when not provided', async () => {
      mkdirSync(join(TEST_WORKSPACE, 'testdir'), { recursive: true });

      const response = await handleFSRequest(
        new Request('http://localhost/api/fs?action=readdir', { method: 'GET' }),
      );

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/fs/reset', () => {
    it('deletes all workspace contents and returns count', async () => {
      writeFileSync(join(TEST_WORKSPACE, 'file1.txt'), 'a');
      writeFileSync(join(TEST_WORKSPACE, 'file2.txt'), 'b');
      mkdirSync(join(TEST_WORKSPACE, 'folder'), { recursive: true });

      const response = await handleFSRequest(
        new Request('http://localhost/api/fs/reset', { method: 'POST' }),
      );
      const body = (await getResponseBody(response)) as { deleted: number };

      expect(response.status).toBe(200);
      expect(body.deleted).toBe(3);
      expect(existsSync(join(TEST_WORKSPACE, 'file1.txt'))).toBe(false);
      expect(existsSync(TEST_WORKSPACE)).toBe(true);
    });

    it('returns 0 when workspace is already empty', async () => {
      const response = await handleFSRequest(
        new Request('http://localhost/api/fs/reset', { method: 'POST' }),
      );
      const body = (await getResponseBody(response)) as { deleted: number };

      expect(response.status).toBe(200);
      expect(body.deleted).toBe(0);
    });
  });

  describe('POST /api/fs/seed', () => {
    const TEST_PUBLIC = join(import.meta.dir, '__test_seed_public__');
    const TEST_MANIFEST = join(TEST_PUBLIC, 'fs-manifest.json');
    const originalManifest = process.env.MANIFEST_FILE;
    const originalPublic = process.env.PUBLIC_PATH;

    beforeEach(() => {
      mkdirSync(TEST_PUBLIC, { recursive: true });
      mkdirSync(join(TEST_PUBLIC, 'Desktop'), { recursive: true });
      writeFileSync(join(TEST_PUBLIC, 'Desktop', 'seed.txt'), 'seeded');
      writeFileSync(
        TEST_MANIFEST,
        JSON.stringify({
          folders: ['Desktop'],
          files: [{ name: 'seed.txt', folder: 'Desktop', url: 'Desktop/seed.txt' }],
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

    it('seeds workspace from manifest and returns count', async () => {
      const response = await handleFSRequest(
        new Request('http://localhost/api/fs/seed', { method: 'POST' }),
      );
      const body = (await getResponseBody(response)) as { seeded: boolean; count: number };

      expect(response.status).toBe(200);
      expect(body.seeded).toBe(true);
      expect(body.count).toBe(1);
      expect(existsSync(join(TEST_WORKSPACE, 'Desktop', 'seed.txt'))).toBe(true);
    });

    it('returns seeded: false when manifest is missing', async () => {
      process.env.MANIFEST_FILE = join(TEST_PUBLIC, 'nonexistent.json');

      const response = await handleFSRequest(
        new Request('http://localhost/api/fs/seed', { method: 'POST' }),
      );
      const body = (await getResponseBody(response)) as { seeded: boolean; count: number };

      expect(response.status).toBe(200);
      expect(body.seeded).toBe(false);
    });
  });
});
