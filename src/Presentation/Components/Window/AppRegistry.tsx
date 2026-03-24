import type { MenuBarComponent } from '@/Shared/Interfaces/IWindowContentProps';
import { initRegistry, type AppRegistryEntry, type AppComponent } from './helperRegistry';
import {
  CalendarApp,
  StorybookApp,
  DeviceInfoApp,
  LinkedinApp,
  GithubApp,
  DosEmulatorApp,
  MenuEditApp,
  NotesApp,
  NotesMenuBar,
  MenuEditMenuBar,
} from './lazyApps';

// Core apps - loaded synchronously (always needed immediately)
import WelcomeApp from '@presentation/Components/Apps/WelcomeApp';
import FilesApp from '@presentation/Components/Apps/FilesApp/FilesApp';
import SettingsApp from '@presentation/Components/Apps/SettingsApp/SettingsApp';
import { SettingsMenuBar } from '@presentation/Components/Apps/SettingsApp/SettingsMenuBar';
import PdfApp from '@presentation/Components/Apps/PdfApp/PdfApp';
import { PdfMenuBar } from '@presentation/Components/Apps/PdfApp/PdfMenuBar';
import ImageViewerApp from '@presentation/Components/Apps/ImageViewerApp/ImageViewerApp';
import { ImageViewerMenuBar } from '@presentation/Components/Apps/ImageViewerApp/ImageViewerMenuBar';
import UploaderApp from '@presentation/Components/Apps/UploaderApp/UploaderApp';
import CreateItemApp from '@presentation/Components/Shared/CreateItemApp/CreateItemApp';
import TerminalApp from '@presentation/Components/Apps/TerminalApp/TerminalApp';
import { TerminalMenuBar } from '@presentation/Components/Apps/TerminalApp/TerminalMenuBar';
import CodeServerApp from '@presentation/Components/Apps/CodeServerApp/CodeServerApp';

const registry: Record<string, AppRegistryEntry> = {
  welcome: {
    component: WelcomeApp,
    appName: 'Welcome',
  },
  calendar: {
    component: CalendarApp as AppComponent,
    isLazy: true,
    appName: 'Calendar',
  },
  files: {
    component: FilesApp,
    appName: 'Files',
  },
  pdf: {
    component: PdfApp,
    MenuBarComponent: PdfMenuBar,
    appName: 'PDF',
  },
  storybook: {
    component: StorybookApp as AppComponent,
    isLazy: true,
    appName: 'Storybook',
  },
  'image-viewer': {
    component: ImageViewerApp,
    MenuBarComponent: ImageViewerMenuBar,
    appName: 'Image Viewer',
  },
  notepad: {
    component: NotesApp as AppComponent,
    MenuBarComponent: NotesMenuBar as MenuBarComponent,
    isLazy: true,
    appName: 'Notepad',
  },
  createItem: {
    component: CreateItemApp,
    appName: 'Create Item',
  },
  terminal: {
    component: TerminalApp,
    MenuBarComponent: TerminalMenuBar,
    appName: 'Terminal',
  },
  'code-server': {
    component: CodeServerApp,
    appName: 'VS Code',
  },
  settings: {
    component: SettingsApp,
    MenuBarComponent: SettingsMenuBar,
    appName: 'Settings',
  },
  linkedin: {
    component: LinkedinApp as AppComponent,
    isLazy: true,
    appName: 'LinkedIn',
  },
  github: {
    component: GithubApp as AppComponent,
    isLazy: true,
    appName: 'GitHub',
  },
  'dos-emulator': {
    component: DosEmulatorApp as AppComponent,
    isLazy: true,
    appName: 'DOS Emulator',
  },
  doom: {
    component: DosEmulatorApp as AppComponent,
    isLazy: true,
    appName: 'DOOM',
  },
  uploader: {
    component: UploaderApp,
    appName: 'Uploader',
  },
  'device-info': {
    component: DeviceInfoApp as AppComponent,
    isLazy: true,
    appName: 'Device Info',
  },
  menuedit: {
    component: MenuEditApp as AppComponent,
    MenuBarComponent: MenuEditMenuBar as MenuBarComponent,
    isLazy: true,
    appName: 'Menu Editor',
  },
};

// Initialize helper registry
initRegistry(registry);

export { registry };
export type { AppRegistryEntry, AppComponent };
