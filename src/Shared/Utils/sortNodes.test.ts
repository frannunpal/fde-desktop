import { describe, it, expect } from 'vitest';
import {
  sortNodes,
  sortDesktopIcons,
  sortDesktopIconsByMode,
  sortNodesByMode,
  SortOptions,
} from './sortNodes';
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

  it('should sort apps by DESKTOP_APPS_ORDER, then alphabetically for folders and files', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'Notepad', appId: 'notepad' }),
      makeIcon({ name: 'Files', appId: 'files' }), // pos 8 in DESKTOP_APPS_ORDER
      makeIcon({ name: 'z.txt', appId: 'notepad', nodeId: 'n1' }),
      makeIcon({ name: 'a.txt', appId: 'notepad', nodeId: 'n2' }),
      makeIcon({ name: 'Doom', appId: 'doom' }), // pos 9 in DESKTOP_APPS_ORDER
    ];

    // Act
    const result = sortDesktopIcons(icons);

    // Assert - apps sorted by DESKTOP_APPS_ORDER (notepad=5, files=8, doom=9)
    // Then files alphabetically (a.txt, z.txt)
    expect(result.map(i => i.name)).toEqual(['Notepad', 'Files', 'Doom', 'a.txt', 'z.txt']);
  });

  it('should place apps not in DESKTOP_APPS_ORDER at the end of app group', () => {
    // Arrange
    const icons = [
      makeIcon({ name: 'Unknown App', appId: 'unknown-app' }), // not in DESKTOP_APPS_ORDER
      makeIcon({ name: 'Notepad', appId: 'notepad' }),
      makeIcon({ name: 'Settings', appId: 'settings' }),
    ];

    // Act
    const result = sortDesktopIcons(icons);

    // Assert - apps in DESKTOP_APPS_ORDER first, then unknown apps
    // DESKTOP_APPS_ORDER: welcome(0), uploader(1), terminal(2), storybook(3), settings(4), notepad(5), ...
    // So order: Settings(4), Notepad(5), Unknown App(Infinity)
    expect(result.map(i => i.name)).toEqual(['Settings', 'Notepad', 'Unknown App']);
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

describe('sortDesktopIconsByMode', () => {
  const icons = [
    makeIcon({ name: 'Zebra.txt', appId: 'notepad', nodeId: 'n1' }),
    makeIcon({ name: 'Alpha.txt', appId: 'notepad', nodeId: 'n2' }),
    makeIcon({ name: 'Settings', appId: 'settings' }),
    makeIcon({ name: 'Documents', appId: 'files', nodeId: 'n3' }),
  ];

  it('should sort by default mode (DESKTOP_APPS_ORDER)', () => {
    const result = sortDesktopIconsByMode(icons, 'default');
    // Apps by DESKTOP_APPS_ORDER: Settings(4)
    // Then folders: Documents
    // Then files alphabetically: Alpha.txt, Zebra.txt
    expect(result.map(i => i.name)).toEqual(['Settings', 'Documents', 'Alpha.txt', 'Zebra.txt']);
  });

  it('should sort by name ascending', () => {
    const result = sortDesktopIconsByMode(icons, 'name-asc');
    expect(result.map(i => i.name)).toEqual(['Alpha.txt', 'Documents', 'Settings', 'Zebra.txt']);
  });

  it('should sort by name descending', () => {
    const result = sortDesktopIconsByMode(icons, 'name-desc');
    expect(result.map(i => i.name)).toEqual(['Zebra.txt', 'Settings', 'Documents', 'Alpha.txt']);
  });

  it('should sort by type (apps first, then folders, then files)', () => {
    const result = sortDesktopIconsByMode(icons, 'type');
    // Apps: Settings
    // Folders: Documents
    // Files (alphabetically): Alpha.txt, Zebra.txt
    expect(result.map(i => i.name)).toEqual(['Settings', 'Documents', 'Alpha.txt', 'Zebra.txt']);
  });
});

describe('sortNodesByMode', () => {
  const nodes: FSNode[] = [
    makeNode('f1', 'Zebra.txt', 'file'),
    makeNode('f2', 'Alpha.txt', 'file'),
    makeNode('d1', 'Documents', 'folder'),
    makeNode('d2', 'Apps', 'folder'),
  ];

  it('should sort by default mode (folders first, then files, alphabetically)', () => {
    const result = sortNodesByMode(nodes, 'default');
    // Folders alphabetically: Apps, Documents
    // Files alphabetically: Alpha.txt, Zebra.txt
    expect(result.map(n => n.name)).toEqual(['Apps', 'Documents', 'Alpha.txt', 'Zebra.txt']);
  });

  it('should sort by name ascending', () => {
    const result = sortNodesByMode(nodes, 'name-asc');
    expect(result.map(n => n.name)).toEqual(['Alpha.txt', 'Apps', 'Documents', 'Zebra.txt']);
  });

  it('should sort by name descending', () => {
    const result = sortNodesByMode(nodes, 'name-desc');
    expect(result.map(n => n.name)).toEqual(['Zebra.txt', 'Documents', 'Apps', 'Alpha.txt']);
  });

  it('should sort by type (same as default for nodes)', () => {
    const result = sortNodesByMode(nodes, 'type');
    expect(result.map(n => n.name)).toEqual(['Apps', 'Documents', 'Alpha.txt', 'Zebra.txt']);
  });
});
