import { lazy } from 'react';
import type { MenuBarComponent } from '../../interfaces';

// Core apps — dynamic imports generate separate chunks when tsup splitting is enabled
export const FilesAppLazy = lazy(() => import('../Apps/FilesApp/FilesApp'));
export const NotesAppLazy = lazy(() => import('../Apps/NotesApp/NotesApp'));
export const ImageViewerAppLazy = lazy(() => import('../Apps/ImageViewerApp/ImageViewerApp'));
export const PdfAppLazy = lazy(() => import('../Apps/PdfApp/PdfApp'));
export const MenuEditAppLazy = lazy(() => import('../Apps/MenuEditApp/MenuEditApp'));
export const UploaderAppLazy = lazy(() => import('../Apps/UploaderApp/UploaderApp'));
export const SettingsAppLazy = lazy(() => import('../Apps/SettingsApp/SettingsApp'));
export const DeviceInfoAppLazy = lazy(() => import('../Apps/DeviceInfoApp/DeviceInfoApp'));
export const CalendarAppLazy = lazy(() => import('../Apps/CalendarApp/CalendarApp'));
export const CreateItemAppLazy = lazy(() => import('../Shared/CreateItemApp/CreateItemApp'));

// Core menu bars — lazy loaded
export const NotesMenuBarLazy = lazy(() =>
  import('../Apps/NotesApp/NotesMenuBar').then(m => ({ default: m.NotesMenuBar })),
) as MenuBarComponent;

export const MenuEditMenuBarLazy = lazy(() =>
  import('../Apps/MenuEditApp/MenuEditMenuBar').then(m => ({ default: m.MenuEditMenuBar })),
) as MenuBarComponent;

export const SettingsMenuBarLazy = lazy(() =>
  import('../Apps/SettingsApp/SettingsMenuBar').then(m => ({ default: m.SettingsMenuBar })),
) as MenuBarComponent;

export const PdfMenuBarLazy = lazy(() =>
  import('../Apps/PdfApp/PdfMenuBar').then(m => ({ default: m.PdfMenuBar })),
) as MenuBarComponent;

export const ImageViewerMenuBarLazy = lazy(() =>
  import('../Apps/ImageViewerApp/ImageViewerMenuBar').then(m => ({
    default: m.ImageViewerMenuBar,
  })),
) as MenuBarComponent;

export const TerminalAppLazy = lazy(() => import('../Apps/TerminalApp/TerminalApp'));

export const TerminalMenuBarLazy = lazy(() =>
  import('../Apps/TerminalApp/TerminalMenuBar').then(m => ({ default: m.TerminalMenuBar })),
) as MenuBarComponent;

export const CodeServerAppLazy = lazy(() => import('../Apps/CodeServerApp/CodeServerApp'));

export const StorybookAppLazy = lazy(() => import('../Apps/StorybookApp/StorybookApp'));
