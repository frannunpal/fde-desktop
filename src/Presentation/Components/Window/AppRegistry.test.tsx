// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi } from 'vitest';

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

const { getAppComponent, getMenuBarBuilder, getMenuBarComponent } = await import('./AppRegistry');

describe('AppRegistry', () => {
  describe('getAppComponent', () => {
    it('should return CalendarApp for "calendar"', () => {
      expect(typeof getAppComponent('calendar')).toBe('function');
    });

    it('should return FilesApp for "files"', () => {
      expect(typeof getAppComponent('files')).toBe('function');
    });

    it('should return PdfApp for "pdf"', () => {
      expect(typeof getAppComponent('pdf')).toBe('function');
    });

    it('should return StorybookApp for "storybook"', () => {
      expect(typeof getAppComponent('storybook')).toBe('function');
    });

    it('should return ImageViewerApp for "image-viewer"', () => {
      expect(typeof getAppComponent('image-viewer')).toBe('function');
    });

    it('should return NotesApp for "notepad"', () => {
      expect(typeof getAppComponent('notepad')).toBe('function');
    });

    it('should return CreateItemApp for "createItem"', () => {
      expect(typeof getAppComponent('createItem')).toBe('function');
    });

    it('should return a component for "settings"', () => {
      expect(typeof getAppComponent('settings')).toBe('function');
    });

    it('should return a component for "linkedin"', () => {
      expect(typeof getAppComponent('linkedin')).toBe('function');
    });

    it('should return a component for "github"', () => {
      expect(typeof getAppComponent('github')).toBe('function');
    });

    it('should return a component for unknown content types', () => {
      expect(typeof getAppComponent('unknown-app')).toBe('function');
    });

    it('should return a component for "terminal"', () => {
      expect(typeof getAppComponent('terminal')).toBe('function');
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
  });

  describe('getMenuBarComponent', () => {
    it('should return a component for "image-viewer"', () => {
      expect(typeof getMenuBarComponent('image-viewer')).toBe('function');
    });

    it('should return a component for "notepad"', () => {
      expect(typeof getMenuBarComponent('notepad')).toBe('function');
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
});
