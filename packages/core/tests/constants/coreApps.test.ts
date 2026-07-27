import { describe, it, expect } from 'vitest';
import {
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
  CalculatorApp,
  CORE_APPS,
  CORE_APP_IDS,
  DEFAULT_WINDOW_DIMENSIONS,
} from '../../src/constants/coreApps';

describe('coreApps exports', () => {
  describe('individual app exports', () => {
    it('should export FilesApp with correct id', () => {
      expect(FilesApp.id).toBe('files');
      expect(FilesApp.name).toBe('FilesApp');
      expect(FilesApp.icon).toBe('📁');
    });

    it('should export SettingsApp with correct id', () => {
      expect(SettingsApp.id).toBe('settings');
      expect(SettingsApp.name).toBe('Settings');
    });

    it('should export NotepadApp with correct id', () => {
      expect(NotepadApp.id).toBe('notepad');
      expect(NotepadApp.name).toBe('Notepad');
    });

    it('should export ImageViewerApp with correct id', () => {
      expect(ImageViewerApp.id).toBe('image-viewer');
      expect(ImageViewerApp.name).toBe('Image Viewer');
    });

    it('should export PdfApp with correct id', () => {
      expect(PdfApp.id).toBe('pdf');
      expect(PdfApp.name).toBe('PDF Viewer');
    });

    it('should export UploaderApp with correct id', () => {
      expect(UploaderApp.id).toBe('uploader');
      expect(UploaderApp.name).toBe('Uploader');
    });

    it('should export MenuEditApp with correct id', () => {
      expect(MenuEditApp.id).toBe('menuedit');
      expect(MenuEditApp.name).toBe('MenuEdit');
    });

    it('should export DeviceInfoApp with correct id', () => {
      expect(DeviceInfoApp.id).toBe('device-info');
      expect(DeviceInfoApp.name).toBe('Device Info');
      expect(DeviceInfoApp.canMaximize).toBe(false);
      expect(DeviceInfoApp.alwaysOnTop).toBe(true);
    });

    it('should export CalendarApp with correct id', () => {
      expect(CalendarApp.id).toBe('calendar');
      expect(CalendarApp.name).toBe('Calendar');
      expect(CalendarApp.canMaximize).toBe(false);
    });

    it('should export CalculatorApp with correct id', () => {
      expect(CalculatorApp.id).toBe('calculator');
      expect(CalculatorApp.name).toBe('Calculator');
      expect(CalculatorApp.icon).toBe('🔢');
      expect(CalculatorApp.singleWindow).toBe(true);
      expect(CalculatorApp.canMaximize).toBe(false);
    });
  });

  describe('CORE_APPS array', () => {
    it('should contain all core apps', () => {
      expect(CORE_APPS).toHaveLength(11);
      expect(CORE_APPS).toContain(FilesApp);
      expect(CORE_APPS).toContain(SettingsApp);
      expect(CORE_APPS).toContain(NotepadApp);
      expect(CORE_APPS).toContain(ImageViewerApp);
      expect(CORE_APPS).toContain(PdfApp);
      expect(CORE_APPS).toContain(UploaderApp);
      expect(CORE_APPS).toContain(MenuEditApp);
      expect(CORE_APPS).toContain(DeviceInfoApp);
      expect(CORE_APPS).toContain(CalendarApp);
      expect(CORE_APPS).toContain(CalculatorApp);
    });

    it('CORE_APP_IDS should match CORE_APPS ids', () => {
      const ids = CORE_APPS.map(a => a.id);
      expect(CORE_APP_IDS).toEqual(ids);
    });
  });

  describe('DEFAULT_WINDOW_DIMENSIONS', () => {
    it('should have correct default values', () => {
      expect(DEFAULT_WINDOW_DIMENSIONS.defaultWidth).toBe(800);
      expect(DEFAULT_WINDOW_DIMENSIONS.defaultHeight).toBe(600);
      expect(DEFAULT_WINDOW_DIMENSIONS.minWidth).toBe(640);
      expect(DEFAULT_WINDOW_DIMENSIONS.minHeight).toBe(480);
    });
  });
});
