import type { AppRegistryEntry, AppComponent, MenuBarComponent } from './helperRegistry';

export const CORE_REGISTRY: Record<string, AppRegistryEntry> = {
  files: {
    component: await import('../Apps/FilesApp/FilesApp').then(m => m.default),
    appName: 'Files',
  },
  settings: {
    component: await import('../Apps/SettingsApp/SettingsApp').then(m => m.default),
    MenuBarComponent: (await import('../Apps/SettingsApp/MenuBar/SettingsMenuBar').then(
      m => m.default,
    )) as MenuBarComponent,
    appName: 'Settings',
  },
  pdf: {
    component: await import('../Apps/PdfApp/PdfApp').then(m => m.default),
    MenuBarComponent: (await import('../Apps/PdfApp/PdfMenuBar').then(
      m => m.default,
    )) as MenuBarComponent,
    appName: 'PDF',
  },
  'image-viewer': {
    component: await import('../Apps/ImageViewerApp/ImageViewerApp').then(m => m.default),
    MenuBarComponent: (await import('../Apps/ImageViewerApp/ImageViewerMenuBar').then(
      m => m.default,
    )) as MenuBarComponent,
    appName: 'Image Viewer',
  },
  uploader: {
    component: await import('../Apps/UploaderApp/UploaderApp').then(m => m.default),
    appName: 'Uploader',
  },
  createItem: {
    component: await import('../Shared/CreateItemApp/CreateItemApp').then(m => m.default),
    appName: 'Create Item',
  },
  'device-info': {
    component: await import('../Apps/DeviceInfoApp/DeviceInfoApp').then(m => m.default),
    isLazy: true,
    appName: 'Device Info',
  },
  menuedit: {
    component: await import('../Apps/MenuEditApp/MenuEditApp').then(m => m.default),
    MenuBarComponent: (await import('../Apps/MenuEditApp/MenuBar/MenuEditMenuBar').then(
      m => m.default,
    )) as MenuBarComponent,
    isLazy: true,
    appName: 'Menu Editor',
  },
  notepad: {
    component: await import('../Apps/NotesApp/NotesApp').then(m => m.default),
    MenuBarComponent: (await import('../Apps/NotesApp/NotesMenuBar').then(
      m => m.default,
    )) as MenuBarComponent,
    isLazy: true,
    appName: 'Notepad',
  },
  calendar: {
    component: await import('../Apps/CalendarApp/CalendarApp').then(m => m.default),
    isLazy: true,
    appName: 'Calendar',
  },
};
