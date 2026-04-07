import { describe, it, expect } from 'vitest';
import {
  sortNodes,
  sortDesktopIcons,
  sortDesktopIconsByMode,
  sortNodesByMode,
  TYPE_ORDER,
} from './sortNodes';
import type { FSNode } from '../types';
import type { DesktopIconEntity } from '../interfaces';

const makeNode = (id: string, name: string, type: 'file' | 'folder'): FSNode =>
  ({
    id,
    name,
    type,
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as FSNode;

const makeIcon = (
  id: string,
  name: string,
  appId = 'notepad',
  nodeId?: string,
): DesktopIconEntity => ({ id, name, appId, icon: '', x: 0, y: 0, nodeId });

describe('sortNodes', () => {
  it('places folders before files', () => {
    // Arrange
    const nodes = [makeNode('1', 'b.txt', 'file'), makeNode('2', 'aFolder', 'folder')];

    // Act
    const sorted = sortNodes(nodes);

    // Assert
    expect(sorted[0].type).toBe('folder');
    expect(sorted[1].type).toBe('file');
  });

  it('sorts folders alphabetically among themselves', () => {
    const nodes = [
      makeNode('1', 'Zoo', 'folder'),
      makeNode('2', 'Alpha', 'folder'),
      makeNode('3', 'Middle', 'folder'),
    ];
    const sorted = sortNodes(nodes);
    expect(sorted.map(n => n.name)).toEqual(['Alpha', 'Middle', 'Zoo']);
  });

  it('sorts files alphabetically among themselves', () => {
    const nodes = [makeNode('1', 'z.txt', 'file'), makeNode('2', 'a.txt', 'file')];
    const sorted = sortNodes(nodes);
    expect(sorted.map(n => n.name)).toEqual(['a.txt', 'z.txt']);
  });

  it('returns empty array for empty input', () => {
    expect(sortNodes([])).toEqual([]);
  });
});

describe('TYPE_ORDER', () => {
  it('defines app < folder < file ordering', () => {
    expect(TYPE_ORDER.app).toBeLessThan(TYPE_ORDER.folder);
    expect(TYPE_ORDER.folder).toBeLessThan(TYPE_ORDER.file);
  });
});

describe('sortDesktopIcons', () => {
  it('sorts apps before folder-icons before file-icons', () => {
    // Arrange
    const icons = [
      makeIcon('f', 'file.txt', 'notepad', 'node-file'),
      makeIcon('folder', 'Documents', 'files', 'node-folder'),
      makeIcon('app', 'Settings', 'settings'),
    ];

    // Act
    const sorted = sortDesktopIcons(icons);

    // Assert
    expect(sorted[0].appId).toBe('settings'); // app
    expect(sorted[1].appId).toBe('files'); // folder
    expect(sorted[2].appId).toBe('notepad'); // file
  });

  it('respects desktopAppsOrder for apps', () => {
    const icons = [
      makeIcon('a', 'Files', 'files'),
      makeIcon('b', 'Settings', 'settings'),
      makeIcon('c', 'Notepad', 'notepad'),
    ];
    const order = ['notepad', 'settings', 'files'] as const;
    const sorted = sortDesktopIcons(icons, order);
    expect(sorted.map(i => i.appId)).toEqual(['notepad', 'settings', 'files']);
  });

  it('puts apps with unknown appId at the end of apps group', () => {
    const icons = [makeIcon('a', 'Unknown', 'unknown'), makeIcon('b', 'Notepad', 'notepad')];
    const order = ['notepad'] as const;
    const sorted = sortDesktopIcons(icons, order);
    expect(sorted[0].appId).toBe('notepad');
    expect(sorted[1].appId).toBe('unknown');
  });
});

describe('sortDesktopIconsByMode', () => {
  it('"name-asc" sorts alphabetically ascending', () => {
    const icons = [makeIcon('z', 'Zoo'), makeIcon('a', 'Alpha')];
    const sorted = sortDesktopIconsByMode(icons, 'name-asc');
    expect(sorted.map(i => i.name)).toEqual(['Alpha', 'Zoo']);
  });

  it('"name-desc" sorts alphabetically descending', () => {
    const icons = [makeIcon('a', 'Alpha'), makeIcon('z', 'Zoo')];
    const sorted = sortDesktopIconsByMode(icons, 'name-desc');
    expect(sorted.map(i => i.name)).toEqual(['Zoo', 'Alpha']);
  });

  it('"default" delegates to sortDesktopIcons (type order)', () => {
    const icons = [
      makeIcon('f', 'file.txt', 'notepad', 'node-file'),
      makeIcon('app', 'Settings', 'settings'),
    ];
    const sorted = sortDesktopIconsByMode(icons, 'default');
    expect(sorted[0].appId).toBe('settings');
  });
});

describe('sortNodesByMode', () => {
  it('"name-asc" sorts nodes alphabetically ascending', () => {
    const nodes = [makeNode('1', 'z.txt', 'file'), makeNode('2', 'a.txt', 'file')];
    const sorted = sortNodesByMode(nodes, 'name-asc');
    expect(sorted.map(n => n.name)).toEqual(['a.txt', 'z.txt']);
  });

  it('"name-desc" sorts nodes alphabetically descending', () => {
    const nodes = [makeNode('1', 'a.txt', 'file'), makeNode('2', 'z.txt', 'file')];
    const sorted = sortNodesByMode(nodes, 'name-desc');
    expect(sorted.map(n => n.name)).toEqual(['z.txt', 'a.txt']);
  });

  it('"default" puts folders before files', () => {
    const nodes = [makeNode('1', 'b.txt', 'file'), makeNode('2', 'a-folder', 'folder')];
    const sorted = sortNodesByMode(nodes, 'default');
    expect(sorted[0].type).toBe('folder');
  });
});
