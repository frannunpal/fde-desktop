import { describe, it, expect } from 'vitest';
import {
  getAppIdForMime,
  registerAppFileHandler,
  IMAGE_MIME_TYPES,
  TEXT_MIME_TYPES,
} from '../../src/utils/getAppIdForMime';
import { createMockFileNode } from '../../src/test/Utils/testFactories';

describe('getAppIdForMime (mimeType overload)', () => {
  it('should return "pdf" for application/pdf', () => {
    expect(getAppIdForMime('application/pdf')).toBe('pdf');
  });

  it.each([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/svg+xml',
    'image/webp',
    'image/bmp',
    'image/avif',
  ])('should return "image-viewer" for %s', mimeType => {
    expect(getAppIdForMime(mimeType)).toBe('image-viewer');
  });

  it.each(['text/plain', 'text/markdown', 'text/x-markdown', 'text/html'])(
    'should return "notepad" for %s',
    mimeType => {
      expect(getAppIdForMime(mimeType)).toBe('notepad');
    },
  );

  it('should return "dos-emulator" for application/zip', () => {
    expect(getAppIdForMime('application/zip')).toBe('dos-emulator');
  });

  it('should return "dos-emulator" for application/jsdos', () => {
    expect(getAppIdForMime('application/jsdos')).toBe('dos-emulator');
  });

  it('should return "files" for unknown mimeType', () => {
    expect(getAppIdForMime('application/octet-stream')).toBe('files');
  });

  it('should return "files" for undefined', () => {
    expect(getAppIdForMime(undefined)).toBe('files');
  });
});

describe('getAppIdForMime (FileNode overload)', () => {
  it('should return correct contentData for PDF files', () => {
    const node = createMockFileNode({
      id: 'pdf-123',
      name: 'document.pdf',
      mimeType: 'application/pdf',
      url: 'Desktop/document.pdf',
    });

    const result = getAppIdForMime(node);

    expect(result).not.toBeNull();
    expect(result?.appId).toBe('pdf');
    expect(result?.contentData).toEqual({
      src: 'Desktop/document.pdf',
    });
  });

  it('should return correct contentData for image files', () => {
    const node = createMockFileNode({
      id: 'img-456',
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      url: 'Images/photo.jpg',
    });

    const result = getAppIdForMime(node);

    expect(result).not.toBeNull();
    expect(result?.appId).toBe('image-viewer');
    expect(result?.contentData).toEqual({
      src: 'Images/photo.jpg',
    });
  });

  it('should return correct contentData for text/markdown files', () => {
    const node = createMockFileNode({
      id: 'md-789',
      name: 'readme.md',
      mimeType: 'text/markdown',
      url: 'Desktop/readme.md',
    });

    const result = getAppIdForMime(node);

    expect(result).not.toBeNull();
    expect(result?.appId).toBe('notepad');
    expect(result?.contentData).toEqual({
      url: 'Desktop/readme.md',
      initialName: 'readme.md',
      fileId: 'md-789',
    });
  });

  it('should return correct contentData for text/plain files', () => {
    const node = createMockFileNode({
      id: 'txt-001',
      name: 'notes.txt',
      mimeType: 'text/plain',
      url: 'Documents/notes.txt',
    });

    const result = getAppIdForMime(node);

    expect(result).not.toBeNull();
    expect(result?.appId).toBe('notepad');
    expect(result?.contentData).toEqual({
      url: 'Documents/notes.txt',
      initialName: 'notes.txt',
      fileId: 'txt-001',
    });
  });

  it('should use node.name as fallback when url is undefined', () => {
    const node = createMockFileNode({
      name: 'local-image.png',
      mimeType: 'image/png',
      url: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result?.contentData.src).toBe('local-image.png');
  });

  it('should return null for unsupported file types', () => {
    const node = createMockFileNode({
      mimeType: 'video/mp4',
    });

    const result = getAppIdForMime(node);

    expect(result).toBeNull();
  });

  it('should return dos-emulator for application/zip', () => {
    const node = createMockFileNode({
      mimeType: 'application/zip',
      name: 'game.zip',
      url: 'Games/game.zip',
    });

    const result = getAppIdForMime(node);

    expect(result).toEqual({
      appId: 'dos-emulator',
      contentData: {
        autoLoad: {
          url: 'Games/game.zip',
          name: 'game.zip',
        },
      },
    });
  });

  it('should use node.name as fallback when url is undefined for dos-emulator', () => {
    const node = createMockFileNode({
      mimeType: 'application/jsdos',
      name: 'game.jsdos',
      url: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result).toEqual({
      appId: 'dos-emulator',
      contentData: {
        autoLoad: {
          url: 'game.jsdos',
          name: 'game.jsdos',
        },
      },
    });
  });

  it('should return dos-emulator for application/jsdos', () => {
    const node = createMockFileNode({
      mimeType: 'application/jsdos',
      name: 'game.jsdos',
      url: 'Games/game.jsdos',
    });

    const result = getAppIdForMime(node);

    expect(result).toEqual({
      appId: 'dos-emulator',
      contentData: {
        autoLoad: {
          url: 'Games/game.jsdos',
          name: 'game.jsdos',
        },
      },
    });
  });

  it('should return dos-emulator for application/x-zip-compressed', () => {
    const node = createMockFileNode({
      mimeType: 'application/x-zip-compressed',
      name: 'archive.zip',
      url: 'Games/archive.zip',
    });

    const result = getAppIdForMime(node);

    expect(result).toEqual({
      appId: 'dos-emulator',
      contentData: {
        autoLoad: {
          url: 'Games/archive.zip',
          name: 'archive.zip',
        },
      },
    });
  });

  it('should return null for audio files', () => {
    const node = createMockFileNode({
      mimeType: 'audio/mpeg',
    });

    const result = getAppIdForMime(node);

    expect(result).toBeNull();
  });

  it('should return null when mimeType is undefined', () => {
    const node = createMockFileNode({
      name: 'unknown.xyz',
      mimeType: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result).toBeNull();
  });

  it('should handle undefined url in notepad contentData', () => {
    const node = createMockFileNode({
      id: 'file-id',
      name: 'untitled.txt',
      mimeType: 'text/plain',
      url: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result?.appId).toBe('notepad');
    expect(result?.contentData).toEqual({
      url: undefined,
      initialName: 'untitled.txt',
      fileId: 'file-id',
    });
  });
});

describe('registerAppFileHandler', () => {
  it('should allow registering new file handlers', () => {
    registerAppFileHandler({
      appId: 'test-app',
      mimeTypes: ['application/x-test'],
      transformContentData: node => ({ testId: node.id }),
    });

    expect(getAppIdForMime('application/x-test')).toBe('test-app');
  });

  it('should use custom transformContentData for registered handlers', () => {
    registerAppFileHandler({
      appId: 'custom-handler',
      mimeTypes: ['application/x-custom'],
      transformContentData: node => ({
        customUrl: node.url,
        customName: node.name.toUpperCase(),
      }),
    });

    const node = createMockFileNode({
      id: 'custom-001',
      name: 'custom.file',
      mimeType: 'application/x-custom',
      url: 'custom/file.path',
    });

    const result = getAppIdForMime(node);

    expect(result?.appId).toBe('custom-handler');
    expect(result?.contentData).toEqual({
      customUrl: 'custom/file.path',
      customName: 'CUSTOM.FILE',
    });
  });

  it('should support function-based mime type matching', () => {
    registerAppFileHandler({
      appId: 'video-player',
      mimeTypes: (mimeType: string) => mimeType.startsWith('video/'),
      transformContentData: node => ({ videoSrc: node.url }),
    });

    expect(getAppIdForMime('video/mp4')).toBe('video-player');
    expect(getAppIdForMime('video/webm')).toBe('video-player');
    expect(getAppIdForMime('audio/mp3')).toBe('files');
  });

  it('should handle array-based mime type matching', () => {
    registerAppFileHandler({
      appId: 'audio-player',
      mimeTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
      transformContentData: node => ({ audioSrc: node.url }),
    });

    expect(getAppIdForMime('audio/mpeg')).toBe('audio-player');
    expect(getAppIdForMime('audio/wav')).toBe('audio-player');
    expect(getAppIdForMime('audio/flac')).toBe('files');
  });
});

describe('IMAGE_MIME_TYPES and TEXT_MIME_TYPES constants', () => {
  it('IMAGE_MIME_TYPES should contain common image formats', () => {
    expect(IMAGE_MIME_TYPES.has('image/jpeg')).toBe(true);
    expect(IMAGE_MIME_TYPES.has('image/png')).toBe(true);
    expect(IMAGE_MIME_TYPES.has('image/gif')).toBe(true);
    expect(IMAGE_MIME_TYPES.has('image/svg+xml')).toBe(true);
    expect(IMAGE_MIME_TYPES.has('image/webp')).toBe(true);
    expect(IMAGE_MIME_TYPES.has('image/bmp')).toBe(true);
  });

  it('TEXT_MIME_TYPES should contain common text formats', () => {
    expect(TEXT_MIME_TYPES.has('text/plain')).toBe(true);
    expect(TEXT_MIME_TYPES.has('text/markdown')).toBe(true);
    expect(TEXT_MIME_TYPES.has('text/x-markdown')).toBe(true);
  });
});

describe('overload consistency', () => {
  it('both overloads should find the same handler', () => {
    const mimeTypes = ['application/pdf', 'image/jpeg', 'text/plain', 'image/png', 'text/markdown'];

    mimeTypes.forEach(mimeType => {
      const appId = getAppIdForMime(mimeType);
      const node = createMockFileNode({ mimeType, url: 'test.file' });
      const result = getAppIdForMime(node);

      expect(result?.appId).toBe(appId);
    });
  });
});

describe('getAppIdForMime - edge cases', () => {
  it('should handle files with url as undefined', () => {
    const node = createMockFileNode({
      name: 'file.txt',
      mimeType: 'text/plain',
      url: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result).not.toBeNull();
    expect(result?.appId).toBe('notepad');
    expect(result?.contentData.url).toBeUndefined();
    expect(result?.contentData.initialName).toBe('file.txt');
  });

  it('should handle files with mimeType as empty string', () => {
    const result = getAppIdForMime('');

    expect(result).toBe('files');
  });

  it('should handle files with mimeType containing charset', () => {
    const result = getAppIdForMime('text/plain; charset=utf-8');

    expect(result).toBe('notepad');
  });

  it('should handle files with mimeType as undefined in FileNode', () => {
    const node = createMockFileNode({
      name: 'unknown-file',
      mimeType: undefined,
    });

    const result = getAppIdForMime(node);

    expect(result).toBeNull();
  });

  it('should handle text/html files correctly', () => {
    const result = getAppIdForMime('text/html');

    expect(result).toBe('notepad');
  });

  it('should handle text/x-markdown files correctly', () => {
    const result = getAppIdForMime('text/x-markdown');

    expect(result).toBe('notepad');
  });
});
