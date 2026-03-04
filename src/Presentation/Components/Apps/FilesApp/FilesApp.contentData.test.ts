import { describe, it, expect } from 'vitest';
import { getAppIdForMime } from '@/Shared/Utils/getAppIdForMime';
import type { FileNode } from '@/Shared/Interfaces/FileNode';

/**
 * Mapping of MIME types to app IDs.
 * This is the source of truth for which app opens which file type.
 *
 * HOW TO ADD A NEW FILE TYPE:
 * 1. Go to src/Shared/Utils/getAppIdForMime.ts
 * 2. Register your app with registerAppFileHandler()
 * 3. Define which MIME types it handles and how to transform contentData
 * 4. Tests below will automatically verify the integration
 *
 * Example: Adding support for .json files
 * In getAppIdForMime.ts:
 *   registerAppFileHandler({
 *     appId: 'json-viewer',
 *     mimeTypes: ['application/json'],
 *     transformContentData: (node) => ({ src: node.url ?? node.name }),
 *   });
 */
export const MIME_TO_APP_MAP: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'image-viewer',
  'image/png': 'image-viewer',
  'image/gif': 'image-viewer',
  'image/svg+xml': 'image-viewer',
  'image/webp': 'image-viewer',
  'image/bmp': 'image-viewer',
  'text/plain': 'notepad',
  'text/markdown': 'notepad',
  'text/x-markdown': 'notepad',
};

/**
 * Expected contentData fields for each app.
 * When FilesApp opens a file, it must pass the correct fields to the target app.
 */
export const APP_CONTENT_DATA_FIELDS: Record<string, string[]> = {
  pdf: ['src'],
  'image-viewer': ['src'],
  notepad: ['url', 'initialName', 'fileId'],
};

/**
 * Create a mock FileNode for testing.
 */
function createMockFileNode(overrides: Partial<FileNode>): FileNode {
  return {
    id: 'test-file-id',
    name: 'test-file.ext',
    type: 'file',
    content: 'test content',
    mimeType: 'text/plain',
    ...overrides,
  } as FileNode;
}

describe('FilesApp to App contentData integration', () => {
  it.each(Object.entries(MIME_TO_APP_MAP))(
    'should pass correct contentData for %s files to %s app',
    (mimeType, expectedAppId) => {
      const expectedFields = APP_CONTENT_DATA_FIELDS[expectedAppId];
      expect(expectedFields).toBeDefined();

      const mockNode = createMockFileNode({
        id: 'test-file-id',
        name: 'test-file.ext',
        mimeType,
        url: 'https://example.com/test-file.ext',
      });

      const result = getAppIdForMime(mockNode);

      expect(result).not.toBeNull();
      expect(result?.appId).toBe(expectedAppId);

      expectedFields.forEach(field => {
        expect(result?.contentData).toHaveProperty(field);
      });
    },
  );

  it('should pass fileId for notepad app to enable saving updates', () => {
    const mockNode = createMockFileNode({
      id: 'file-123',
      name: 'document.md',
      mimeType: 'text/markdown',
      url: 'Desktop/document.md',
    });

    const result = getAppIdForMime(mockNode);

    expect(result?.appId).toBe('notepad');
    expect(result?.contentData.fileId).toBe('file-123');
    expect(result?.contentData.initialName).toBe('document.md');
    expect(result?.contentData.url).toBe('Desktop/document.md');
  });

  it('should pass src for image-viewer app', () => {
    const mockNode = createMockFileNode({
      id: 'img-456',
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      url: 'Desktop/photo.jpg',
    });

    const result = getAppIdForMime(mockNode);

    expect(result?.appId).toBe('image-viewer');
    expect(result?.contentData.src).toBe('Desktop/photo.jpg');
  });

  it('should pass src for pdf app', () => {
    const mockNode = createMockFileNode({
      id: 'pdf-789',
      name: 'document.pdf',
      mimeType: 'application/pdf',
      url: 'Desktop/document.pdf',
    });

    const result = getAppIdForMime(mockNode);

    expect(result?.appId).toBe('pdf');
    expect(result?.contentData.src).toBe('Desktop/document.pdf');
  });

  it('should return null for unsupported MIME types', () => {
    const mockNode = createMockFileNode({
      mimeType: 'video/mp4',
    });

    const result = getAppIdForMime(mockNode);

    expect(result).toBeNull();
  });
});

describe('App contentData field requirements', () => {
  it.each(Object.entries(APP_CONTENT_DATA_FIELDS))(
    '%s app must have defined required fields',
    (_appId, requiredFields) => {
      expect(Array.isArray(requiredFields)).toBe(true);
      expect(requiredFields.length).toBeGreaterThan(0);
    },
  );

  it('all MIME types in MIME_TO_APP_MAP must map to a known app', () => {
    const knownApps = Object.keys(APP_CONTENT_DATA_FIELDS);
    Object.values(MIME_TO_APP_MAP).forEach(appId => {
      expect(knownApps).toContain(appId);
    });
  });
});

describe('FilesApp handleOpenFile behavior', () => {
  it('should map each supported MIME type to its correct app', () => {
    Object.entries(MIME_TO_APP_MAP).forEach(([mimeType, expectedAppId]) => {
      expect(getAppIdForMime(mimeType)).toBe(expectedAppId);
    });
  });

  it('should return "files" fallback for unknown MIME types', () => {
    expect(getAppIdForMime('application/unknown')).toBe('files');
    expect(getAppIdForMime('video/mp4')).toBe('files');
    expect(getAppIdForMime('audio/mp3')).toBe('files');
    expect(getAppIdForMime(undefined)).toBe('files');
  });
});

describe('ContentData transformation consistency', () => {
  it('notepad must receive all fields needed for file saving workflow', () => {
    const requiredForSave = ['fileId', 'initialName', 'url'] as const;

    requiredForSave.forEach(field => {
      expect(APP_CONTENT_DATA_FIELDS.notepad).toContain(field);
    });
  });

  it('image-viewer and pdf only need src field', () => {
    expect(APP_CONTENT_DATA_FIELDS['image-viewer']).toEqual(['src']);
    expect(APP_CONTENT_DATA_FIELDS.pdf).toEqual(['src']);
  });
});
