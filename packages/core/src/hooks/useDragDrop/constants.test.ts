// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { DRAG_ITEM_TYPES, DROP_TARGET_TYPES, ACCEPTED_TYPES } from './constants';

describe('DRAG_ITEM_TYPES', () => {
  it('contains APP, FILE and FOLDER values', () => {
    expect(DRAG_ITEM_TYPES.APP).toBe('app');
    expect(DRAG_ITEM_TYPES.FILE).toBe('file');
    expect(DRAG_ITEM_TYPES.FOLDER).toBe('folder');
  });
});

describe('DROP_TARGET_TYPES', () => {
  it('contains all 5 target type values', () => {
    expect(DROP_TARGET_TYPES.LAUNCHER_FOLDER).toBe('launcher-folder');
    expect(DROP_TARGET_TYPES.FILESYSTEM_FOLDER).toBe('filesystem-folder');
    expect(DROP_TARGET_TYPES.DESKTOP).toBe('desktop');
    expect(DROP_TARGET_TYPES.AVAILABLE_APPS).toBe('available-apps');
    expect(DROP_TARGET_TYPES.WINDOW).toBe('window');
  });
});

describe('ACCEPTED_TYPES', () => {
  it('window only accepts file', () => {
    expect(ACCEPTED_TYPES['window']).toEqual(['file']);
    expect(ACCEPTED_TYPES['window']).not.toContain('folder');
    expect(ACCEPTED_TYPES['window']).not.toContain('app');
  });

  it('filesystem-folder accepts file and folder', () => {
    expect(ACCEPTED_TYPES['filesystem-folder']).toContain('file');
    expect(ACCEPTED_TYPES['filesystem-folder']).toContain('folder');
    expect(ACCEPTED_TYPES['filesystem-folder']).not.toContain('app');
  });

  it('desktop accepts file, folder and app', () => {
    expect(ACCEPTED_TYPES['desktop']).toContain('file');
    expect(ACCEPTED_TYPES['desktop']).toContain('folder');
    expect(ACCEPTED_TYPES['desktop']).toContain('app');
  });

  it('launcher-folder only accepts app', () => {
    expect(ACCEPTED_TYPES['launcher-folder']).toEqual(['app']);
    expect(ACCEPTED_TYPES['launcher-folder']).not.toContain('file');
    expect(ACCEPTED_TYPES['launcher-folder']).not.toContain('folder');
  });

  it('available-apps only accepts app', () => {
    expect(ACCEPTED_TYPES['available-apps']).toEqual(['app']);
    expect(ACCEPTED_TYPES['available-apps']).not.toContain('file');
  });

  it('covers all drop target types — no missing entries', () => {
    const allTargetTypes: string[] = [
      'launcher-folder',
      'filesystem-folder',
      'desktop',
      'available-apps',
      'window',
    ];
    for (const type of allTargetTypes) {
      expect(ACCEPTED_TYPES).toHaveProperty(type);
    }
  });
});
