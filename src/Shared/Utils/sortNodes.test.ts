import { describe, it, expect } from 'vitest';
import { sortNodes, sortDesktopIcons, SortOptions } from './sortNodes';
import type { FSNode } from '@/Shared/Types/FileSystemTypes';
import type { DesktopIconEntity } from '@/Shared/Interfaces/IDesktopIcon';

const makeNode = (id: string, name: string, type: 'file' | 'folder'): FSNode =>
  ({
    id,
    name,
    type,
    parentId: null,
    children: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as FSNode;

describe('sortNodes', () => {
  it('should return folders before files', () => {
    // Arrange
    const nodes: FSNode[] = [
      makeNode('f1', 'notes.txt', 'file'),
      makeNode('d1', 'Documents', 'folder'),
    ];

    // Act
    const result = sortNodes(nodes);

    // Assert
    expect(result[0].type).toBe('folder');
    expect(result[1].type).toBe('file');
  });

  it('should sort folders alphabetically', () => {
    // Arrange
    const nodes: FSNode[] = [
      makeNode('d2', 'Zebra', 'folder'),
      makeNode('d1', 'Alpha', 'folder'),
      makeNode('d3', 'Mango', 'folder'),
    ];

    // Act
    const result = sortNodes(nodes);

    // Assert
    expect(result.map(n => n.name)).toEqual(['Alpha', 'Mango', 'Zebra']);
  });

  it('should sort files alphabetically', () => {
    // Arrange
    const nodes: FSNode[] = [
      makeNode('f3', 'z.txt', 'file'),
      makeNode('f1', 'a.txt', 'file'),
      makeNode('f2', 'm.txt', 'file'),
    ];

    // Act
    const result = sortNodes(nodes);

    // Assert
    expect(result.map(n => n.name)).toEqual(['a.txt', 'm.txt', 'z.txt']);
  });

  it('should return an empty array when given no nodes', () => {
    // Act & Assert
    expect(sortNodes([])).toEqual([]);
  });

  it('should not mutate the original array', () => {
    // Arrange
    const nodes: FSNode[] = [makeNode('f1', 'b.txt', 'file'), makeNode('f2', 'a.txt', 'file')];
    const original = [...nodes];

    // Act
    sortNodes(nodes);

    // Assert
    expect(nodes).toEqual(original);
  });
});

const makeIcon = (overrides: Partial<DesktopIconEntity> & { name: string }): DesktopIconEntity => ({
  id: overrides.name,
  icon: '📄',
  x: 0,
  y: 0,
  appId: 'notepad',
  ...overrides,
});

describe('SortOptions', () => {
  it('should expose BY_TYPE, BY_NAME, BY_DATE', () => {
    expect(SortOptions.BY_TYPE).toBe('byType');
    expect(SortOptions.BY_NAME).toBe('byName');
    expect(SortOptions.BY_DATE).toBe('byDate');
  });
});

describe('sortDesktopIcons', () => {
  it('should return apps before folders before files', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'photo.png', appId: 'image-viewer', nodeId: 'n1' }),
      makeIcon({ name: 'Documents', appId: 'files', nodeId: 'n2' }),
      makeIcon({ name: 'Settings', appId: 'settings' }),
    ];

    // Act
    const result = sortDesktopIcons(icons);

    // Assert
    expect(result.map(i => i.name)).toEqual(['Settings', 'Documents', 'photo.png']);
  });

  it('should sort alphabetically within each group', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'Notepad', appId: 'notepad' }),
      makeIcon({ name: 'Files', appId: 'files' }),
      makeIcon({ name: 'z.txt', appId: 'notepad', nodeId: 'n1' }),
      makeIcon({ name: 'a.txt', appId: 'notepad', nodeId: 'n2' }),
      makeIcon({ name: 'Doom', appId: 'doom' }),
    ];

    // Act
    const result = sortDesktopIcons(icons);

    // Assert
    expect(result.map(i => i.name)).toEqual(['Doom', 'Files', 'Notepad', 'a.txt', 'z.txt']);
  });

  it('should return an empty array when given no icons', () => {
    // Act & Assert
    expect(sortDesktopIcons([])).toEqual([]);
  });

  it('should not mutate the original array', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'b.txt', appId: 'notepad', nodeId: 'n1' }),
      makeIcon({ name: 'Settings', appId: 'settings' }),
    ];
    const original = [...icons];

    // Act
    sortDesktopIcons(icons);

    // Assert
    expect(icons).toEqual(original);
  });

  it('should treat icons with nodeId and appId "files" as folders', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'Projects', appId: 'files', nodeId: 'folder-1' }),
      makeIcon({ name: 'readme.md', appId: 'notepad', nodeId: 'file-1' }),
    ];

    // Act
    const result = sortDesktopIcons(icons);

    // Assert — folder before file
    expect(result[0].name).toBe('Projects');
    expect(result[1].name).toBe('readme.md');
  });
});
