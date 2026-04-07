import { describe, it, expect } from 'vitest';
import { getMimeTypeFromExtension } from './getMimeTypeFromExtension';

describe('getMimeTypeFromExtension', () => {
  it('returns the correct MIME type for known text extensions', () => {
    expect(getMimeTypeFromExtension('file.txt')).toBe('text/plain');
    expect(getMimeTypeFromExtension('file.md')).toBe('text/markdown');
    expect(getMimeTypeFromExtension('file.markdown')).toBe('text/markdown');
    expect(getMimeTypeFromExtension('file.html')).toBe('text/html');
    expect(getMimeTypeFromExtension('file.css')).toBe('text/css');
    expect(getMimeTypeFromExtension('file.js')).toBe('text/javascript');
    expect(getMimeTypeFromExtension('file.json')).toBe('application/json');
  });

  it('returns the correct MIME type for image extensions', () => {
    expect(getMimeTypeFromExtension('photo.jpg')).toBe('image/jpeg');
    expect(getMimeTypeFromExtension('photo.jpeg')).toBe('image/jpeg');
    expect(getMimeTypeFromExtension('photo.png')).toBe('image/png');
    expect(getMimeTypeFromExtension('photo.gif')).toBe('image/gif');
    expect(getMimeTypeFromExtension('icon.svg')).toBe('image/svg+xml');
    expect(getMimeTypeFromExtension('photo.webp')).toBe('image/webp');
    expect(getMimeTypeFromExtension('photo.bmp')).toBe('image/bmp');
  });

  it('returns the correct MIME type for document extensions', () => {
    expect(getMimeTypeFromExtension('doc.pdf')).toBe('application/pdf');
    expect(getMimeTypeFromExtension('game.jsdos')).toBe('application/jsdos');
    expect(getMimeTypeFromExtension('archive.zip')).toBe('application/zip');
  });

  it('is case-insensitive for the extension', () => {
    expect(getMimeTypeFromExtension('photo.JPG')).toBe('image/jpeg');
    expect(getMimeTypeFromExtension('DOC.PDF')).toBe('application/pdf');
  });

  it('returns undefined for unknown extensions', () => {
    expect(getMimeTypeFromExtension('file.xyz')).toBeUndefined();
    expect(getMimeTypeFromExtension('file.unknown')).toBeUndefined();
  });

  it('returns undefined for files with no extension', () => {
    expect(getMimeTypeFromExtension('Makefile')).toBeUndefined();
  });

  it('returns undefined for files ending with a dot', () => {
    expect(getMimeTypeFromExtension('file.')).toBeUndefined();
  });

  it('correctly handles files with multiple dots', () => {
    // Uses the last extension
    expect(getMimeTypeFromExtension('archive.tar.gz')).toBeUndefined();
    expect(getMimeTypeFromExtension('report.final.pdf')).toBe('application/pdf');
  });
});
