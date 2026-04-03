import { describe, it, expect } from 'vitest';
import {
  PREDEFINED_LAUNCHER_FOLDERS,
  DEFAULT_LAUNCHER_FOLDERS,
  CUSTOM_APPS_FOLDER_ID,
} from '../../src/constants/launcherFolders';

describe('launcherFolders', () => {
  describe('CUSTOM_APPS_FOLDER_ID', () => {
    it('should have correct id', () => {
      expect(CUSTOM_APPS_FOLDER_ID).toBe('launcher-folder-custom-apps');
    });
  });

  describe('PREDEFINED_LAUNCHER_FOLDERS', () => {
    it('should have 5 folders', () => {
      expect(PREDEFINED_LAUNCHER_FOLDERS).toHaveLength(5);
    });

    it('should include Custom Apps folder', () => {
      const customAppsFolder = PREDEFINED_LAUNCHER_FOLDERS.find(
        f => f.id === CUSTOM_APPS_FOLDER_ID,
      );
      expect(customAppsFolder).toBeDefined();
      expect(customAppsFolder?.name).toBe('Custom Apps');
      expect(customAppsFolder?.fcIcon).toBe('VscExtensions');
      expect(customAppsFolder?.isPredefined).toBe(true);
      expect(customAppsFolder?.appIds).toEqual([]);
    });

    it('should have all folders marked as predefined', () => {
      PREDEFINED_LAUNCHER_FOLDERS.forEach(folder => {
        expect(folder.isPredefined).toBe(true);
      });
    });

    it('should have all folders with fcIcon', () => {
      PREDEFINED_LAUNCHER_FOLDERS.forEach(folder => {
        expect(folder.fcIcon).toBeDefined();
        expect(folder.fcIcon.length).toBeGreaterThan(0);
      });
    });

    it('should have unique folder ids', () => {
      const ids = PREDEFINED_LAUNCHER_FOLDERS.map(f => f.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have correct order values', () => {
      const orders = PREDEFINED_LAUNCHER_FOLDERS.map(f => f.order);
      expect(orders).toEqual([0, 1, 2, 3, 4]);
    });

    it('should have social links folder', () => {
      const socialLinks = PREDEFINED_LAUNCHER_FOLDERS.find(
        f => f.id === 'launcher-folder-social-links',
      );
      expect(socialLinks).toBeDefined();
      expect(socialLinks?.fcIcon).toBe('VscAccount');
      expect(socialLinks?.appIds).toContain('github');
      expect(socialLinks?.appIds).toContain('linkedin');
    });

    it('should have office folder', () => {
      const office = PREDEFINED_LAUNCHER_FOLDERS.find(f => f.id === 'launcher-folder-office');
      expect(office).toBeDefined();
      expect(office?.fcIcon).toBe('VscLibrary');
      expect(office?.appIds).toContain('notepad');
    });

    it('should have programming folder', () => {
      const programming = PREDEFINED_LAUNCHER_FOLDERS.find(
        f => f.id === 'launcher-folder-programming',
      );
      expect(programming).toBeDefined();
      expect(programming?.fcIcon).toBe('VscGitPullRequest');
      expect(programming?.appIds).toContain('terminal');
    });

    it('should have games folder', () => {
      const games = PREDEFINED_LAUNCHER_FOLDERS.find(f => f.id === 'launcher-folder-games');
      expect(games).toBeDefined();
      expect(games?.fcIcon).toBe('VscGame');
      expect(games?.appIds).toContain('dos-emulator');
    });

    it('should have custom apps folder with empty appIds', () => {
      const customApps = PREDEFINED_LAUNCHER_FOLDERS.find(f => f.id === CUSTOM_APPS_FOLDER_ID);
      expect(customApps?.appIds).toEqual([]);
    });

    it('should have custom apps folder as last folder', () => {
      const lastFolder = PREDEFINED_LAUNCHER_FOLDERS[PREDEFINED_LAUNCHER_FOLDERS.length - 1];
      expect(lastFolder.id).toBe(CUSTOM_APPS_FOLDER_ID);
    });
  });

  describe('DEFAULT_LAUNCHER_FOLDERS', () => {
    it('should equal PREDEFINED_LAUNCHER_FOLDERS', () => {
      expect(DEFAULT_LAUNCHER_FOLDERS).toEqual(PREDEFINED_LAUNCHER_FOLDERS);
    });

    it('should have same length as PREDEFINED_LAUNCHER_FOLDERS', () => {
      expect(DEFAULT_LAUNCHER_FOLDERS.length).toBe(PREDEFINED_LAUNCHER_FOLDERS.length);
    });
  });

  describe('Folder icons', () => {
    it('all folders should have valid icon prefixes', () => {
      const validPrefixes = ['Fc', 'Vsc', 'Fi'];
      PREDEFINED_LAUNCHER_FOLDERS.forEach(folder => {
        const hasValidPrefix = validPrefixes.some(prefix => folder.fcIcon.startsWith(prefix));
        expect(hasValidPrefix).toBe(true);
      });
    });
  });
});
