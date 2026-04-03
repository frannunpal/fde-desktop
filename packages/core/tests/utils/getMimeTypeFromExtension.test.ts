import { describe, it, expect } from 'vitest';
import { getMimeTypeFromExtension } from '../../src/utils/getMimeTypeFromExtension';

describe('getMimeTypeFromExtension', () => {
  it('should return text/plain for .txt files', () => {
    expect(getMimeTypeFromExtension('notes.txt')).toBe('text/plain');
  });

  it('should return text/markdown for .md files', () => {
    expect(getMimeTypeFromExtension('README.md')).toBe('text/markdown');
  });

  it('should return application/pdf for .pdf files', () => {
    expect(getMimeTypeFromExtension('document.pdf')).toBe('application/pdf');
  });

  it('should return image/jpeg for .jpg files', () => {
    expect(getMimeTypeFromExtension('photo.jpg')).toBe('image/jpeg');
  });

  it('should return image/jpeg for .jpeg files', () => {
    expect(getMimeTypeFromExtension('photo.jpeg')).toBe('image/jpeg');
  });

  it('should return image/png for .png files', () => {
    expect(getMimeTypeFromExtension('screenshot.png')).toBe('image/png');
  });

  it('should return image/gif for .gif files', () => {
    expect(getMimeTypeFromExtension('animation.gif')).toBe('image/gif');
  });

  it('should return image/svg+xml for .svg files', () => {
    expect(getMimeTypeFromExtension('icon.svg')).toBe('image/svg+xml');
  });

  it('should return text/html for .html files', () => {
    expect(getMimeTypeFromExtension('index.html')).toBe('text/html');
  });

  it('should return text/html for .htm files', () => {
    expect(getMimeTypeFromExtension('page.htm')).toBe('text/html');
  });

  it('should return undefined for unknown extensions', () => {
    expect(getMimeTypeFromExtension('cosa.srd')).toBeUndefined();
    expect(getMimeTypeFromExtension('data.xyz')).toBeUndefined();
    expect(getMimeTypeFromExtension('file.custom')).toBeUndefined();
  });

  it('should return undefined for files without extension', () => {
    expect(getMimeTypeFromExtension('README')).toBeUndefined();
    expect(getMimeTypeFromExtension('Makefile')).toBeUndefined();
  });

  it('should return undefined for files ending with dot', () => {
    expect(getMimeTypeFromExtension('file.')).toBeUndefined();
  });

  it('should handle case-insensitive extensions', () => {
    expect(getMimeTypeFromExtension('PHOTO.JPG')).toBe('image/jpeg');
    expect(getMimeTypeFromExtension('Document.PDF')).toBe('application/pdf');
    expect(getMimeTypeFromExtension('Icon.SVG')).toBe('image/svg+xml');
  });

  it('should handle multiple dots in filename', () => {
    expect(getMimeTypeFromExtension('archive.tar.gz')).toBeUndefined();
    expect(getMimeTypeFromExtension('notes.backup.txt')).toBe('text/plain');
  });
});
