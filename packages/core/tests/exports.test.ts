import { describe, it, expect } from 'vitest';

describe('Package Exports', () => {
  describe('Apps exports', () => {
    it('should export CORE_APPS', async () => {
      const { CORE_APPS } = await import('../src/index');
      expect(CORE_APPS).toBeDefined();
      expect(Array.isArray(CORE_APPS)).toBe(true);
      expect(CORE_APPS).toHaveLength(9);
    });

    it('should export CORE_APP_IDS', async () => {
      const { CORE_APP_IDS } = await import('../src/index');
      expect(CORE_APP_IDS).toBeDefined();
      expect(Array.isArray(CORE_APP_IDS)).toBe(true);
    });

    it('should export EXTRA_APPS', async () => {
      const { EXTRA_APPS } = await import('../src/index');
      expect(EXTRA_APPS).toBeDefined();
      expect(Array.isArray(EXTRA_APPS)).toBe(true);
      expect(EXTRA_APPS).toHaveLength(8);
    });

    it('should export individual apps', async () => {
      const { FilesApp, SettingsApp, NotepadApp } = await import('../src/index');
      expect(FilesApp).toBeDefined();
      expect(FilesApp.id).toBe('files');
      expect(SettingsApp).toBeDefined();
      expect(SettingsApp.id).toBe('settings');
      expect(NotepadApp).toBeDefined();
      expect(NotepadApp.id).toBe('notepad');
    });

    it('should export DEFAULT_WINDOW_DIMENSIONS', async () => {
      const { DEFAULT_WINDOW_DIMENSIONS } = await import('../src/index');
      expect(DEFAULT_WINDOW_DIMENSIONS).toBeDefined();
      expect(DEFAULT_WINDOW_DIMENSIONS.defaultWidth).toBe(800);
      expect(DEFAULT_WINDOW_DIMENSIONS.defaultHeight).toBe(600);
    });
  });

  describe('Stores exports', () => {
    it('should export useDesktopStore', async () => {
      const { useDesktopStore } = await import('../src/index');
      expect(typeof useDesktopStore).toBe('function');
    });

    it('should export useSettingsStore', async () => {
      const { useSettingsStore } = await import('../src/index');
      expect(typeof useSettingsStore).toBe('function');
    });

    it('should export useCustomAppStore', async () => {
      const { useCustomAppStore } = await import('../src/index');
      expect(typeof useCustomAppStore).toBe('function');
    });

    it('should export useAppTempMemoryStore', async () => {
      const { useAppTempMemoryStore } = await import('../src/index');
      expect(typeof useAppTempMemoryStore).toBe('function');
    });
  });

  describe('Hooks exports', () => {
    it('should export useOpenApp', async () => {
      const { useOpenApp } = await import('../src/index');
      expect(typeof useOpenApp).toBe('function');
    });

    it('should export useNotifications', async () => {
      const { useNotifications } = await import('../src/index');
      expect(typeof useNotifications).toBe('function');
    });

    it('should export useSystemTheme', async () => {
      const { useSystemTheme } = await import('../src/index');
      expect(typeof useSystemTheme).toBe('function');
    });

    it('should export useClock', async () => {
      const { useClock } = await import('../src/index');
      expect(typeof useClock).toBe('function');
    });

    it('should export useAdaptiveDimensions', async () => {
      const { useAdaptiveDimensions } = await import('../src/index');
      expect(typeof useAdaptiveDimensions).toBe('function');
    });

    it('should export useCollapsible', async () => {
      const { useCollapsible } = await import('../src/index');
      expect(typeof useCollapsible).toBe('function');
    });

    it('should export useDownload', async () => {
      const { useDownload } = await import('../src/index');
      expect(typeof useDownload).toBe('function');
    });

    it('should export useSearchFilter', async () => {
      const { useSearchFilter } = await import('../src/index');
      expect(typeof useSearchFilter).toBe('function');
    });
  });

  describe('Utils exports', () => {
    it('should export getRuntime', async () => {
      const { getRuntime } = await import('../src/index');
      expect(typeof getRuntime).toBe('function');
    });

    it('should export isDocker', async () => {
      const { isDocker } = await import('../src/index');
      expect(typeof isDocker).toBe('function');
    });

    it('should export isBrowser', async () => {
      const { isBrowser } = await import('../src/index');
      expect(typeof isBrowser).toBe('function');
    });

    it('should export isElectron', async () => {
      const { isElectron } = await import('../src/index');
      expect(typeof isElectron).toBe('function');
    });

    it('should export uuid', async () => {
      const { generateUUID } = await import('../src/index');
      expect(typeof generateUUID).toBe('function');
    });

    it('should export formatBytes', async () => {
      const { formatBytes } = await import('../src/index');
      expect(typeof formatBytes).toBe('function');
    });
  });

  describe('Constants exports', () => {
    it('should export TASKBAR_HEIGHT', async () => {
      const { TASKBAR_HEIGHT } = await import('../src/index');
      expect(TASKBAR_HEIGHT).toBeDefined();
      expect(typeof TASKBAR_HEIGHT).toBe('number');
    });

    it('should export ICON_COLUMN_WIDTH', async () => {
      const { ICON_COLUMN_WIDTH } = await import('../src/index');
      expect(ICON_COLUMN_WIDTH).toBeDefined();
    });

    it('should export ANIMATION_DURATION', async () => {
      const { ANIMATION_DURATION } = await import('../src/index');
      expect(ANIMATION_DURATION).toBeDefined();
      expect(typeof ANIMATION_DURATION).toBe('number');
    });
  });

  describe('Domain exports', () => {
    it('should export createWindow', async () => {
      const { createWindow } = await import('../src/index');
      expect(typeof createWindow).toBe('function');
    });

    it('should export createDesktopIcon', async () => {
      const { createDesktopIcon } = await import('../src/index');
      expect(typeof createDesktopIcon).toBe('function');
    });
  });

  describe('Infrastructure exports', () => {
    it('should export IndexedDBFileSystem', async () => {
      const { IndexedDBFileSystem } = await import('../src/index');
      expect(IndexedDBFileSystem).toBeDefined();
    });

    it('should export WindowManagerAdapter', async () => {
      const { WindowManagerAdapter } = await import('../src/index');
      expect(WindowManagerAdapter).toBeDefined();
    });

    it('should export DockerFileSystemAdapter', async () => {
      const { DockerFileSystemAdapter } = await import('../src/index');
      expect(DockerFileSystemAdapter).toBeDefined();
    });
  });
});
