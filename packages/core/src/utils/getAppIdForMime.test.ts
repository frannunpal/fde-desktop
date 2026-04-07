import { describe, it, expect } from 'vitest';
import { getAppIdForMime } from './getAppIdForMime';
import type { FileNode } from '../interfaces';

const makeFileNode = (mimeType: string | undefined, url = 'idb://file'): FileNode => ({
  id: 'node-1',
  name: 'test-file',
  type: 'file',
  content: '',
  parentId: null,
  mimeType,
  url,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('getAppIdForMime (string overload)', () => {
  it('returns "pdf" for application/pdf', () => {
    expect(getAppIdForMime('application/pdf')).toBe('pdf');
  });

  it('returns "image-viewer" for image/* MIME types', () => {
    expect(getAppIdForMime('image/jpeg')).toBe('image-viewer');
    expect(getAppIdForMime('image/png')).toBe('image-viewer');
    expect(getAppIdForMime('image/svg+xml')).toBe('image-viewer');
    expect(getAppIdForMime('image/custom')).toBe('image-viewer');
  });

  it('returns "notepad" for text/* MIME types', () => {
    expect(getAppIdForMime('text/plain')).toBe('notepad');
    expect(getAppIdForMime('text/markdown')).toBe('notepad');
    expect(getAppIdForMime('application/json')).toBe('notepad');
    expect(getAppIdForMime('text/custom')).toBe('notepad');
  });

  it('returns "dos-emulator" for jsdos/zip MIME types', () => {
    expect(getAppIdForMime('application/jsdos')).toBe('dos-emulator');
    expect(getAppIdForMime('application/zip')).toBe('dos-emulator');
    expect(getAppIdForMime('application/x-zip-compressed')).toBe('dos-emulator');
  });

  it('returns "files" for unknown MIME types', () => {
    expect(getAppIdForMime('application/octet-stream')).toBe('files');
    expect(getAppIdForMime('video/mp4')).toBe('files');
  });

  it('returns "files" for undefined', () => {
    expect(getAppIdForMime(undefined)).toBe('files');
  });
});

describe('getAppIdForMime (FileNode overload)', () => {
  it('returns appId + contentData for a known MIME type', () => {
    // Arrange
    const node = makeFileNode('application/pdf');

    // Act
    const result = getAppIdForMime(node);

    // Assert
    expect(result).not.toBeNull();
    expect(result?.appId).toBe('pdf');
    expect(result?.contentData).toHaveProperty('src');
  });

  it('returns contentData with src for image-viewer', () => {
    const node = makeFileNode('image/png', 'idb://my-image');
    const result = getAppIdForMime(node);
    expect(result?.appId).toBe('image-viewer');
    expect(result?.contentData.src).toBe('idb://my-image');
  });

  it('returns contentData with url, initialName, fileId for notepad', () => {
    const node = makeFileNode('text/plain', 'idb://readme');
    const result = getAppIdForMime(node);
    expect(result?.appId).toBe('notepad');
    expect(result?.contentData).toMatchObject({
      url: 'idb://readme',
      initialName: 'test-file',
      fileId: 'node-1',
    });
  });

  it('returns null for unknown MIME type', () => {
    const node = makeFileNode('video/mp4');
    expect(getAppIdForMime(node)).toBeNull();
  });

  it('returns null for node with no mimeType', () => {
    const node = makeFileNode(undefined);
    expect(getAppIdForMime(node)).toBeNull();
  });
});
