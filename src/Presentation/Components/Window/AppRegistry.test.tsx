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
vi.mock('@presentation/Components/Apps/NotesApp/NotesApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Shared/CreateItemApp/CreateItemApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Shared/AppEmptyState/AppEmptyState', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/ImageViewerApp/buildImageViewerMenuBar', () => ({
  buildImageViewerMenuBar: vi.fn(() => []),
}));
vi.mock('@presentation/Components/Apps/PdfApp/buildPdfViewerMenuBar', () => ({
  buildPdfViewerMenuBar: vi.fn(() => []),
}));
vi.mock('@presentation/Components/Apps/NotesApp/buildNotesMenuBar', () => ({
  buildNotesMenuBar: vi.fn(() => []),
}));
vi.mock('@presentation/Components/Apps/SettingsApp/SettingsApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/LinkekinApp/LinkedinApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/GithubApp/GithubApp', () => ({
  default: vi.fn(() => null),
}));
vi.mock('@presentation/Components/Apps/SettingsApp/buildSettingsMenuBar', () => ({
  buildSettingsMenuBar: vi.fn(() => []),
}));
vi.mock('@presentation/Store/desktopStore', () => ({
  useDesktopStore: { getState: vi.fn(() => ({ closeWindow: vi.fn() })) },
}));

const { getAppComponent, getMenuBarBuilder } = await import('./AppRegistry');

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
    it('should return a function for "pdf"', () => {
      expect(typeof getMenuBarBuilder('pdf')).toBe('function');
    });

    it('should return a function for "image-viewer"', () => {
      expect(typeof getMenuBarBuilder('image-viewer')).toBe('function');
    });

    it('should return a function for "notepad"', () => {
      expect(typeof getMenuBarBuilder('notepad')).toBe('function');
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
});
