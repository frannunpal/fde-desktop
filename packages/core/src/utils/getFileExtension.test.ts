import { describe, it, expect } from 'vitest';
import { getFileExtension } from './getFileExtension';

describe('getFileExtension', () => {
  it('returns the extension in lowercase', () => {
    expect(getFileExtension('photo.JPG')).toBe('jpg');
    expect(getFileExtension('doc.PDF')).toBe('pdf');
  });

  it('returns extension for common file types', () => {
    expect(getFileExtension('file.txt')).toBe('txt');
    expect(getFileExtension('archive.zip')).toBe('zip');
    expect(getFileExtension('image.png')).toBe('png');
  });

  it('returns only the last extension for files with multiple dots', () => {
    expect(getFileExtension('archive.tar.gz')).toBe('gz');
    expect(getFileExtension('my.file.name.ts')).toBe('ts');
  });

  it('returns the full filename lowercased when there is no dot', () => {
    // split('.').pop() returns the only element when there is no dot
    expect(getFileExtension('Makefile')).toBe('makefile');
  });

  it('returns empty string for empty string input', () => {
    expect(getFileExtension('')).toBe('');
  });

  it('handles dotfiles (hidden files) with no real extension', () => {
    // .gitignore → split gives ['.gitignore'], pop gives '.gitignore'
    expect(getFileExtension('.gitignore')).toBe('gitignore');
  });
});
