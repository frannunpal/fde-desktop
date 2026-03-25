// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi } from 'vitest';
import {
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
} from './helperRegistry';
import { registry } from './AppRegistry';

// Mock all app modules to isolate the registry logic from their dependencies
vi.mock('@presentation/Components/Apps/CalendarApp/CalendarApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/FilesApp/FilesApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/PdfApp/PdfApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/StorybookApp/StorybookApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/ImageViewerApp/ImageViewerApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/ImageViewerApp/ImageViewerMenuBar', () => ({
  ImageViewerMenuBar: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/NotesApp/NotesApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Shared/CreateItemApp/CreateItemApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Shared/AppEmptyState/AppEmptyState', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/PdfApp/PdfMenuBar', () => ({
  PdfMenuBar: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/NotesApp/NotesMenuBar', () => ({
  NotesMenuBar: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/SettingsApp/SettingsApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/SettingsApp/SettingsMenuBar', () => ({
  SettingsMenuBar: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/LinkekinApp/LinkedinApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/GithubApp/GithubApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: { getState: vi.fn(() => ({ closeWindow: vi.fn() })) },
}));

describe('AppRegistry', () => {
  describe('getAppComponent', () => {
    it('should return a component for "calendar"', () => {
      expect(getAppComponent('calendar')).toBeDefined();
    });

    it('should return a component for "files"', () => {
      expect(typeof getAppComponent('files')).toBe('function');
    });

    it('should return a component for "pdf"', () => {
      expect(typeof getAppComponent('pdf')).toBe('function');
    });

    it('should return a component for "storybook"', () => {
      expect(getAppComponent('storybook')).toBeDefined();
    });

    it('should return a component for "image-viewer"', () => {
      expect(typeof getAppComponent('image-viewer')).toBe('function');
    });

    it('should return a component for "notepad"', () => {
      expect(getAppComponent('notepad')).toBeDefined();
    });

    it('should return a component for "createItem"', () => {
      expect(typeof getAppComponent('createItem')).toBe('function');
    });

    it('should return a component for "settings"', () => {
      expect(typeof getAppComponent('settings')).toBe('function');
    });

    it('should return a component for "linkedin"', () => {
      expect(getAppComponent('linkedin')).toBeDefined();
    });

    it('should return a component for "github"', () => {
      expect(getAppComponent('github')).toBeDefined();
    });

    it('should return a component for unknown content types', () => {
      expect(typeof getAppComponent('unknown-app')).toBe('function');
    });

    it('should return a component for "terminal"', () => {
      expect(typeof getAppComponent('terminal')).toBe('function');
    });

    it('should return a component for "code-server"', () => {
      expect(getAppComponent('code-server')).toBeDefined();
    });
  });

  describe('getMenuBarBuilder', () => {
    it('should return undefined for "pdf" (uses MenuBarComponent)', () => {
      expect(getMenuBarBuilder('pdf')).toBeUndefined();
    });

    it('should return undefined for "image-viewer" (uses MenuBarComponent)', () => {
      expect(getMenuBarBuilder('image-viewer')).toBeUndefined();
    });

    it('should return undefined for "notepad" (uses MenuBarComponent)', () => {
      expect(getMenuBarBuilder('notepad')).toBeUndefined();
    });

    it('should return undefined for "settings" (uses MenuBarComponent)', () => {
      expect(getMenuBarBuilder('settings')).toBeUndefined();
    });

    it('should return undefined for "calendar" (no menu bar)', () => {
      expect(getMenuBarBuilder('calendar')).toBeUndefined();
    });

    it('should return undefined for "files" (no menu bar)', () => {
      expect(getMenuBarBuilder('files')).toBeUndefined();
    });

    it('should return undefined for unknown content types', () => {
      expect(getMenuBarBuilder('unknown-app')).toBeUndefined();
    });

    it('should return undefined for "code-server" (no menu bar)', () => {
      expect(getMenuBarBuilder('code-server')).toBeUndefined();
    });
  });

  describe('getMenuBarComponent', () => {
    it('should return a component for "image-viewer"', () => {
      expect(typeof getMenuBarComponent('image-viewer')).toBe('function');
    });

    it('should return a component for "notepad"', () => {
      expect(getMenuBarComponent('notepad')).toBeDefined();
    });

    it('should return a component for "settings"', () => {
      expect(typeof getMenuBarComponent('settings')).toBe('function');
    });

    it('should return a component for "pdf"', () => {
      expect(getMenuBarComponent('pdf')).toBeDefined();
    });

    it('should return undefined for "calendar" (no menu bar)', () => {
      expect(getMenuBarComponent('calendar')).toBeUndefined();
    });

    it('should return undefined for unknown content types', () => {
      expect(getMenuBarComponent('unknown-app')).toBeUndefined();
    });
  });

  describe('isLazyApp', () => {
    it('should return false for synchronous apps', () => {
      expect(isLazyApp('files')).toBe(false);
      expect(isLazyApp('settings')).toBe(false);
      expect(isLazyApp('pdf')).toBe(false);
      expect(isLazyApp('image-viewer')).toBe(false);
    });

    it('should return true for lazy-loaded apps', () => {
      expect(isLazyApp('calendar')).toBe(true);
      expect(isLazyApp('notepad')).toBe(true);
      expect(isLazyApp('storybook')).toBe(true);
    });

    it('should return false for unknown apps', () => {
      expect(isLazyApp('unknown-app')).toBe(false);
    });
  });

  describe('getAppName', () => {
    it('should return app name for known apps', () => {
      expect(getAppName('files')).toBe('Files');
      expect(getAppName('settings')).toBe('Settings');
      expect(getAppName('notepad')).toBe('Notepad');
      expect(getAppName('calendar')).toBe('Calendar');
    });

    it('should return VS Code for code-server', () => {
      expect(getAppName('code-server')).toBe('VS Code');
    });

    it('should return undefined for unknown apps', () => {
      expect(getAppName('unknown-app')).toBeUndefined();
    });
  });

  describe('registry', () => {
    it('should contain all expected apps', () => {
      const expectedApps = [
        'welcome',
        'calendar',
        'files',
        'pdf',
        'storybook',
        'image-viewer',
        'notepad',
        'createItem',
        'terminal',
        'code-server',
        'settings',
        'linkedin',
        'github',
        'dos-emulator',
        'doom',
        'uploader',
        'device-info',
        'menuedit',
      ];
      expectedApps.forEach(appId => {
        expect(registry[appId]).toBeDefined();
      });
    });
  });
});
