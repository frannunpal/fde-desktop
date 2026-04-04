// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  createLauncherFolder,
  createPredefinedLauncherFolder,
  updateLauncherFolder,
  type LauncherFolderInput,
} from '../index';

const baseInput: LauncherFolderInput = {
  name: 'Games',
  fcIcon: 'VscGame',
};

describe('LauncherFolder Entity', () => {
  describe('createLauncherFolder', () => {
    it('should create a launcher folder with the provided input values', () => {
      const folder = createLauncherFolder(baseInput);

      expect(folder.name).toBe('Games');
      expect(folder.fcIcon).toBe('VscGame');
      expect(folder.appIds).toEqual([]);
      expect(folder.isExpanded).toBe(false);
      expect(folder.isPredefined).toBe(false);
      expect(folder.order).toBe(0);
    });

    it('should generate a unique id', () => {
      const folder1 = createLauncherFolder(baseInput);
      const folder2 = createLauncherFolder(baseInput);

      expect(folder1.id).toBeTruthy();
      expect(folder2.id).toBeTruthy();
      expect(folder1.id).not.toBe(folder2.id);
    });

    it('should accept optional appIds', () => {
      const folder = createLauncherFolder({
        ...baseInput,
        appIds: ['doom', 'terminal'],
      });

      expect(folder.appIds).toEqual(['doom', 'terminal']);
    });

    it('should accept optional isExpanded', () => {
      const folder = createLauncherFolder({
        ...baseInput,
        isExpanded: true,
      });

      expect(folder.isExpanded).toBe(true);
    });

    it('should accept optional order', () => {
      const folder = createLauncherFolder({
        ...baseInput,
        order: 5,
      });

      expect(folder.order).toBe(5);
    });

    it('should default isPredefined to false', () => {
      const folder = createLauncherFolder(baseInput);
      expect(folder.isPredefined).toBe(false);
    });
  });

  describe('createPredefinedLauncherFolder', () => {
    it('should create a predefined folder with isPredefined=true', () => {
      const folder = createPredefinedLauncherFolder(baseInput);

      expect(folder.name).toBe('Games');
      expect(folder.isPredefined).toBe(true);
    });

    it('should generate a unique id for predefined folder', () => {
      const folder1 = createPredefinedLauncherFolder(baseInput);
      const folder2 = createPredefinedLauncherFolder(baseInput);

      expect(folder1.id).not.toBe(folder2.id);
    });

    it('should accept appIds for predefined folder', () => {
      const folder = createPredefinedLauncherFolder({
        ...baseInput,
        appIds: ['doom', 'dos-emulator'],
      });

      expect(folder.appIds).toEqual(['doom', 'dos-emulator']);
    });
  });

  describe('updateLauncherFolder', () => {
    it('should update folder name', () => {
      const folder = createLauncherFolder(baseInput);
      const updated = updateLauncherFolder(folder, { name: 'New Name' });

      expect(updated.name).toBe('New Name');
      expect(updated.id).toBe(folder.id);
    });

    it('should update folder icon', () => {
      const folder = createLauncherFolder(baseInput);
      const updated = updateLauncherFolder(folder, { fcIcon: 'VscFolder' });

      expect(updated.fcIcon).toBe('VscFolder');
    });

    it('should update appIds', () => {
      const folder = createLauncherFolder({ ...baseInput, appIds: ['a'] });
      const updated = updateLauncherFolder(folder, { appIds: ['b', 'c'] });

      expect(updated.appIds).toEqual(['b', 'c']);
    });

    it('should update isExpanded', () => {
      const folder = createLauncherFolder(baseInput);
      const updated = updateLauncherFolder(folder, { isExpanded: true });

      expect(updated.isExpanded).toBe(true);
    });

    it('should update order', () => {
      const folder = createLauncherFolder(baseInput);
      const updated = updateLauncherFolder(folder, { order: 10 });

      expect(updated.order).toBe(10);
    });

    it('should not allow updating id', () => {
      const folder = createLauncherFolder(baseInput);
      const updated = updateLauncherFolder(folder, { name: 'Updated' });

      expect(updated.id).toBe(folder.id);
    });

    it('should not allow updating isPredefined through update', () => {
      const folder = createLauncherFolder({ ...baseInput, isPredefined: false });
      const updated = updateLauncherFolder(folder, { name: 'Updated' });

      expect(updated.isPredefined).toBe(false);
    });

    it('should preserve unspecified fields', () => {
      const folder = createLauncherFolder({
        ...baseInput,
        appIds: ['a', 'b'],
        isExpanded: true,
        order: 3,
      });
      const updated = updateLauncherFolder(folder, { name: 'New' });

      expect(updated.appIds).toEqual(['a', 'b']);
      expect(updated.isExpanded).toBe(true);
      expect(updated.order).toBe(3);
    });
  });
});
