import type { FC } from 'react';
import type { AppRegistryEntry } from './helperRegistry';
import type { MenuBarComponent, WindowContentProps } from '../../interfaces';

export type AppComponent = FC<WindowContentProps>;

export const CORE_REGISTRY: Record<string, AppRegistryEntry> = {};

export const initCoreRegistry = async (): Promise<void> => {
  const [
    { default: FilesApp },
    { default: SettingsApp },
    { SettingsMenuBar },
    { default: PdfApp },
    { PdfMenuBar },
    { default: ImageViewerApp },
    { ImageViewerMenuBar },
    { default: UploaderApp },
    { default: CreateItemApp },
    { default: DeviceInfoApp },
    { default: MenuEditApp },
    { MenuEditMenuBar },
    { default: NotesApp },
    { NotesMenuBar },
    { default: CalendarApp },
  ] = await Promise.all([
    import('../Apps/FilesApp/FilesApp'),
    import('../Apps/SettingsApp/SettingsApp'),
    import('../Apps/SettingsApp/SettingsMenuBar'),
    import('../Apps/PdfApp/PdfApp'),
    import('../Apps/PdfApp/PdfMenuBar'),
    import('../Apps/ImageViewerApp/ImageViewerApp'),
    import('../Apps/ImageViewerApp/ImageViewerMenuBar'),
    import('../Apps/UploaderApp/UploaderApp'),
    import('../Shared/CreateItemApp/CreateItemApp'),
    import('../Apps/DeviceInfoApp/DeviceInfoApp'),
    import('../Apps/MenuEditApp/MenuEditApp'),
    import('../Apps/MenuEditApp/MenuEditMenuBar'),
    import('../Apps/NotesApp/NotesApp'),
    import('../Apps/NotesApp/NotesMenuBar'),
    import('../Apps/CalendarApp/CalendarApp'),
  ]);

  const entries: Record<string, AppRegistryEntry> = {
    files: {
      component: FilesApp,
      appName: 'Files',
    },
    settings: {
      component: SettingsApp,
      MenuBarComponent: SettingsMenuBar as MenuBarComponent,
      appName: 'Settings',
    },
    pdf: {
      component: PdfApp,
      MenuBarComponent: PdfMenuBar as MenuBarComponent,
      appName: 'PDF',
    },
    'image-viewer': {
      component: ImageViewerApp,
      MenuBarComponent: ImageViewerMenuBar as MenuBarComponent,
      appName: 'Image Viewer',
    },
    uploader: {
      component: UploaderApp,
      appName: 'Uploader',
    },
    createItem: {
      component: CreateItemApp,
      appName: 'Create Item',
    },
    'device-info': {
      component: DeviceInfoApp,
      isLazy: true,
      appName: 'Device Info',
    },
    menuedit: {
      component: MenuEditApp,
      MenuBarComponent: MenuEditMenuBar as MenuBarComponent,
      isLazy: true,
      appName: 'Menu Editor',
    },
    notepad: {
      component: NotesApp,
      MenuBarComponent: NotesMenuBar as MenuBarComponent,
      isLazy: true,
      appName: 'Notepad',
    },
    calendar: {
      component: CalendarApp,
      isLazy: true,
      appName: 'Calendar',
    },
  };

  Object.assign(CORE_REGISTRY, entries);
};
