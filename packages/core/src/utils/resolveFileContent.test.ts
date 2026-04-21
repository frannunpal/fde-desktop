import { describe, it, expect, vi } from 'vitest';
import { resolveFileContent } from './resolveFileContent';
import type { FileNode } from '../interfaces/FileNode';
import type { IFileSystem } from '../interfaces/IFileSystem';

const makeFs = (readFile?: (path: string) => Promise<string>) =>
  ({
    readFile: readFile ?? vi.fn().mockResolvedValue(''),
  }) as unknown as IFileSystem;

const makeNode = (overrides: Partial<FileNode> = {}): FileNode => ({
  id: 'f1',
  name: 'file.txt',
  type: 'file',
  content: '',
  mimeType: 'text/plain',
  url: '',
  parentId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('resolveFileContent', () => {
  it('returns node.content when it is non-empty', async () => {
    // Arrange
    const node = makeNode({ content: 'hello world' });
    const fs = makeFs();

    // Act
    const result = await resolveFileContent(node, fs);

    // Assert
    expect(result).toBe('hello world');
    expect(fs.readFile).not.toHaveBeenCalled();
  });

  it('reads from server when content is empty and url has a path param', async () => {
    // Arrange
    const node = makeNode({
      content: '',
      url: '/api/fs?action=file&path=%2FDesktop%2Fnotes.txt',
    });
    const fs = makeFs(vi.fn().mockResolvedValue('server content'));

    // Act
    const result = await resolveFileContent(node, fs);

    // Assert
    expect(result).toBe('server content');
    expect(fs.readFile).toHaveBeenCalledWith('/Desktop/notes.txt');
  });

  it('returns empty string when url has no path param', async () => {
    // Arrange
    const node = makeNode({ content: '', url: '/api/fs?action=file' });
    const fs = makeFs();

    // Act
    const result = await resolveFileContent(node, fs);

    // Assert
    expect(result).toBe('');
    expect(fs.readFile).not.toHaveBeenCalled();
  });

  it('returns empty string when url is empty', async () => {
    // Arrange
    const node = makeNode({ content: '', url: '' });
    const fs = makeFs();

    // Act
    const result = await resolveFileContent(node, fs);

    // Assert
    expect(result).toBe('');
  });

  it('returns empty string when readFile throws', async () => {
    // Arrange
    const node = makeNode({
      content: '',
      url: '/api/fs?action=file&path=%2Ffile.txt',
    });
    const fs = makeFs(vi.fn().mockRejectedValue(new Error('Network error')));

    // Act
    const result = await resolveFileContent(node, fs);

    // Assert
    expect(result).toBe('');
  });
});
