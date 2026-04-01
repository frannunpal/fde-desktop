import type { AppEntry } from '@/Shared/Interfaces/IAppEntry';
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
} from './coreApps';
import {
  EXTRA_APPS,
  WelcomeApp,
  StorybookApp,
  LinkedinApp,
  GithubApp,
  TerminalApp,
  CodeServerApp,
  DosEmulatorApp,
  DoomApp,
} from './extraApps';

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
};

export {
  WelcomeApp,
  StorybookApp,
  LinkedinApp,
  GithubApp,
  TerminalApp,
  CodeServerApp,
  DosEmulatorApp,
  DoomApp,
};

export { CORE_APPS, CORE_APP_IDS } from './coreApps';
export { EXTRA_APPS, EXTRA_APP_IDS } from './extraApps';

export const APPS: AppEntry[] = [...CORE_APPS, ...EXTRA_APPS];

export const DESKTOP_APPS_ORDER: string[] = [
  'welcome',
  'uploader',
  'terminal',
  'code-server',
  'storybook',
  'settings',
  'notepad',
  'linkedin',
  'github',
  'files',
  'doom',
];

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
