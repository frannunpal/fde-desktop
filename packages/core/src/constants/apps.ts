import type { AppEntry } from '../interfaces/IAppEntry';
import {
  CORE_APPS,
  DEFAULT_WINDOW_DIMENSIONS,
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
  WikiApp,
  CalculatorApp,
} from './coreApps';
export type { AppEntry };

export {
  DEFAULT_WINDOW_DIMENSIONS,
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
  WikiApp,
  CalculatorApp,
};

export { CORE_APPS, CORE_APP_IDS } from './coreApps';

export const APPS: AppEntry[] = [...CORE_APPS];

export const DESKTOP_APPS_ORDER: string[] = ['uploader', 'settings', 'notepad', 'files', 'wiki'];

export function registerCustomApps(apps: AppEntry[]): void {
  for (const app of apps) {
    if (!APPS.find(a => a.id === app.id)) {
      APPS.push(app);
    }
  }
}

export function registerDesktopApps(appIds: string[]): void {
  for (const id of appIds) {
    if (!DESKTOP_APPS_ORDER.includes(id)) {
      DESKTOP_APPS_ORDER.push(id);
    }
  }
}
