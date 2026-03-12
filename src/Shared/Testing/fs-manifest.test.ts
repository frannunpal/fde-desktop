import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { resolve, basename, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROJECT_ROOT = resolve(__dirname, '../../..');
const MANIFEST_PATH = resolve(PROJECT_ROOT, 'public/fs-manifest.json');
const PUBLIC_PATH = resolve(PROJECT_ROOT, 'public');

interface ManifestFile {
  name: string;
  folder: string;
  mimeType: string;
  url: string;
}

interface Manifest {
  sha: string;
  folders: string[];
  files: ManifestFile[];
}

const EXTENSION_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.md': 'text/markdown',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jsdos': 'application/jsdos',
};

function getExpectedMime(filename: string): string | undefined {
  const ext = extname(filename).toLowerCase();
  return EXTENSION_TO_MIME[ext];
}

function loadManifest(): Manifest {
  const content = readFileSync(MANIFEST_PATH, 'utf-8');
  return JSON.parse(content);
}

describe('fs-manifest.json validation', () => {
  let manifest: Manifest;

  beforeAll(() => {
    manifest = loadManifest();
  });

  describe('manifest structure', () => {
    it('should be valid JSON', () => {
      expect(manifest).toBeDefined();
      expect(manifest.folders).toBeInstanceOf(Array);
      expect(manifest.files).toBeInstanceOf(Array);
    });

    it('should have all required folders defined', () => {
      expect(manifest.folders).toContain('Desktop');
      expect(manifest.folders).toContain('Documents');
      expect(manifest.folders).toContain('Images');
      expect(manifest.folders).toContain('Games');
    });

    it('project paths should exist', () => {
      expect(existsSync(PROJECT_ROOT), `PROJECT_ROOT should exist at ${PROJECT_ROOT}`).toBe(true);
      expect(existsSync(PUBLIC_PATH), `PUBLIC_PATH should exist at ${PUBLIC_PATH}`).toBe(true);
      expect(existsSync(MANIFEST_PATH), `MANIFEST_PATH should exist at ${MANIFEST_PATH}`).toBe(
        true,
      );
    });
  });

  describe('folders exist on disk', () => {
    it('all folders in manifest should exist in public/', () => {
      manifest.folders.forEach(folder => {
        const folderPath = resolve(PUBLIC_PATH, folder);
        expect(existsSync(folderPath)).toBe(true);
        expect(statSync(folderPath).isDirectory()).toBe(true);
      });
    });
  });

  describe('files exist on disk', () => {
    it('all files in manifest should exist in public/', () => {
      manifest.files.forEach(file => {
        const filePath = resolve(PUBLIC_PATH, file.url);
        const exists = existsSync(filePath);
        expect(
          exists,
          `File "${file.url}" should exist at "${filePath}" (PROJECT_ROOT=${PROJECT_ROOT})`,
        ).toBe(true);
        if (exists) {
          expect(statSync(filePath).isFile(), `"${filePath}" should be a file`).toBe(true);
        }
      });
    });
  });

  describe('file URLs match folder structure', () => {
    it('all files should have url starting with their folder', () => {
      manifest.files.forEach(file => {
        expect(file.url.startsWith(`${file.folder}/`)).toBe(true);
      });
    });

    it('all files should have correct URL format (Folder/filename)', () => {
      manifest.files.forEach(file => {
        const parts = file.url.split('/');
        expect(parts).toHaveLength(2);
        expect(parts[0]).toBe(file.folder);
      });
    });
  });

  describe('mimeTypes are correct for file extensions', () => {
    it('all files should have correct mimeType for their extension', () => {
      manifest.files.forEach(file => {
        const expectedMime = getExpectedMime(file.url);
        if (expectedMime) {
          expect(file.mimeType).toBe(expectedMime);
        }
      });
    });
  });

  describe('no orphan files in manifest folders', () => {
    it('all files in folders should be in manifest', () => {
      manifest.folders.forEach(folder => {
        const folderPath = resolve(PUBLIC_PATH, folder);
        if (!existsSync(folderPath)) return;

        const actualFiles = readdirSync(folderPath).filter(f => {
          const fullPath = resolve(folderPath, f);
          return statSync(fullPath).isFile();
        });

        const manifestFilesInFolder = manifest.files
          .filter(f => f.folder === folder)
          .map(f => basename(f.url));

        const orphanFiles = actualFiles.filter(f => !manifestFilesInFolder.includes(f));

        expect(orphanFiles).toHaveLength(0);
      });
    });
  });

  describe('no duplicate entries', () => {
    it('should not have duplicate URLs in manifest', () => {
      const urls = manifest.files.map(f => f.url);
      const uniqueUrls = new Set(urls);
      expect(urls.length).toBe(uniqueUrls.size);
    });

    it('should not have duplicate file names in same folder', () => {
      const folderNames = manifest.files.map(f => `${f.folder}/${f.name}`);
      const uniqueNames = new Set(folderNames);
      expect(folderNames.length).toBe(uniqueNames.size);
    });
  });

  describe('file entries have all required fields', () => {
    it('all entries should have required fields with correct types', () => {
      manifest.files.forEach((file, index) => {
        expect(file.name, `entry ${index} name`).toBeDefined();
        expect(typeof file.name, `entry ${index} name type`).toBe('string');
        expect(file.name.length, `entry ${index} name length`).toBeGreaterThan(0);

        expect(file.folder, `entry ${index} folder`).toBeDefined();
        expect(typeof file.folder, `entry ${index} folder type`).toBe('string');
        expect(manifest.folders, `entry ${index} folder exists`).toContain(file.folder);

        expect(file.mimeType, `entry ${index} mimeType`).toBeDefined();
        expect(typeof file.mimeType, `entry ${index} mimeType type`).toBe('string');
        expect(file.mimeType.length, `entry ${index} mimeType length`).toBeGreaterThan(0);

        expect(file.url, `entry ${index} url`).toBeDefined();
        expect(typeof file.url, `entry ${index} url type`).toBe('string');
        expect(file.url.length, `entry ${index} url length`).toBeGreaterThan(0);
      });
    });
  });

  describe('name field is valid', () => {
    it('all files should have non-empty name field', () => {
      manifest.files.forEach(file => {
        expect(file.name.length).toBeGreaterThan(0);
      });
    });

    it('all file URLs should contain a filename', () => {
      manifest.files.forEach(file => {
        const urlFilename = basename(file.url);
        expect(file.url).toContain(urlFilename);
        expect(urlFilename.length).toBeGreaterThan(0);
      });
    });
  });
});
