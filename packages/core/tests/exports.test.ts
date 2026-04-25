import { describe, it, expect, beforeAll } from 'vitest';

let mod: typeof import('../src/index');

beforeAll(async () => {
  mod = await import('../src/index');
}, 30000);

describe('Package Exports', () => {
  describe('Apps exports', () => {
    it('should export CORE_APPS', () => {
      expect(mod.CORE_APPS).toBeDefined();
      expect(Array.isArray(mod.CORE_APPS)).toBe(true);
      expect(mod.CORE_APPS).toHaveLength(10);
    });

    it('should export CORE_APP_IDS', () => {
      expect(mod.CORE_APP_IDS).toBeDefined();
      expect(Array.isArray(mod.CORE_APP_IDS)).toBe(true);
    });

    it('should export individual lazy apps', () => {
      expect(mod.FilesAppLazy).toBeDefined();
      expect(typeof mod.FilesAppLazy).toBe('object');
      expect(mod.SettingsAppLazy).toBeDefined();
      expect(typeof mod.SettingsAppLazy).toBe('object');
    });

    it('should export DEFAULT_WINDOW_DIMENSIONS', () => {
      expect(mod.DEFAULT_WINDOW_DIMENSIONS).toBeDefined();
      expect(mod.DEFAULT_WINDOW_DIMENSIONS.defaultWidth).toBe(800);
      expect(mod.DEFAULT_WINDOW_DIMENSIONS.defaultHeight).toBe(600);
    });
  });

  describe('Stores exports', () => {
    it('should export useDesktopStore', () => {
      expect(typeof mod.useDesktopStore).toBe('function');
    });

    it('should export useSettingsStore', () => {
      expect(typeof mod.useSettingsStore).toBe('function');
    });

    it('should export useCustomAppStore', () => {
      expect(typeof mod.useCustomAppStore).toBe('function');
    });

    it('should export useAppTempMemoryStore', () => {
      expect(typeof mod.useAppTempMemoryStore).toBe('function');
    });
  });

  describe('Hooks exports', () => {
    it('should export useOpenApp', () => {
      expect(typeof mod.useOpenApp).toBe('function');
    });

    it('should export useNotifications', () => {
      expect(typeof mod.useNotifications).toBe('function');
    });

    it('should export useSystemTheme', () => {
      expect(typeof mod.useSystemTheme).toBe('function');
    });

    it('should export useClock', () => {
      expect(typeof mod.useClock).toBe('function');
    });

    it('should export useAdaptiveDimensions', () => {
      expect(typeof mod.useAdaptiveDimensions).toBe('function');
    });

    it('should export useCollapsible', () => {
      expect(typeof mod.useCollapsible).toBe('function');
    });

    it('should export useDownload', () => {
      expect(typeof mod.useDownload).toBe('function');
    });

    it('should export useSearchFilter', () => {
      expect(typeof mod.useSearchFilter).toBe('function');
    });
  });

  describe('Utils exports', () => {
    it('should export getRuntime', () => {
      expect(typeof mod.getRuntime).toBe('function');
    });

    it('should export isDocker', () => {
      expect(typeof mod.isDocker).toBe('function');
    });

    it('should export isBrowser', () => {
      expect(typeof mod.isBrowser).toBe('function');
    });

    it('should export isElectron', () => {
      expect(typeof mod.isElectron).toBe('function');
    });

    it('should export uuid', () => {
      expect(typeof mod.generateUUID).toBe('function');
    });

    it('should export formatBytes', () => {
      expect(typeof mod.formatBytes).toBe('function');
    });
  });

  describe('Constants exports', () => {
    it('should export TASKBAR_HEIGHT', () => {
      expect(mod.TASKBAR_HEIGHT).toBeDefined();
      expect(typeof mod.TASKBAR_HEIGHT).toBe('number');
    });

    it('should export ICON_COLUMN_WIDTH', () => {
      expect(mod.ICON_COLUMN_WIDTH).toBeDefined();
    });

    it('should export ANIMATION_DURATION', () => {
      expect(mod.ANIMATION_DURATION).toBeDefined();
      expect(typeof mod.ANIMATION_DURATION).toBe('number');
    });
  });

  describe('Domain exports', () => {
    it('should export createWindow', () => {
      expect(typeof mod.createWindow).toBe('function');
    });

    it('should export createDesktopIcon', () => {
      expect(typeof mod.createDesktopIcon).toBe('function');
    });
  });

  describe('Infrastructure exports', () => {
    it('should export IndexedDBFileSystem', () => {
      expect(mod.IndexedDBFileSystem).toBeDefined();
    });

    it('should export WindowManagerAdapter', () => {
      expect(mod.WindowManagerAdapter).toBeDefined();
    });

    it('should export DockerFileSystemAdapter', () => {
      expect(mod.DockerFileSystemAdapter).toBeDefined();
    });
  });
});
