import { lazy } from 'react';
import type { MenuBarComponent } from '@fde-desktop/fde-core';

// Core apps - loaded from @fde-desktop/fde-core
export const CalendarApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.CalendarApp })),
);
export const StorybookApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.StorybookApp })),
);
export const DeviceInfoApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.DeviceInfoApp })),
);
export const MenuEditApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.MenuEditApp })),
);
export const NotesApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.NotesApp })),
);
export const FilesApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.FilesApp })),
);
export const SettingsApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.SettingsApp })),
);
export const PdfApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.PdfApp })),
);
export const ImageViewerApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.ImageViewerApp })),
);
export const UploaderApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.UploaderApp })),
);
export const CreateItemApp = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.CreateItemApp })),
);

// MenuBars from core
export const NotesMenuBar = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.NotesMenuBar })),
) as MenuBarComponent;
export const MenuEditMenuBar = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.MenuEditMenuBar })),
) as MenuBarComponent;
export const SettingsMenuBar = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.SettingsMenuBar })),
) as MenuBarComponent;
export const PdfMenuBar = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.PdfMenuBar })),
) as MenuBarComponent;
export const ImageViewerMenuBar = lazy(() =>
  import('@fde-desktop/fde-core').then(m => ({ default: m.ImageViewerMenuBar })),
) as MenuBarComponent;

export const TerminalApp = lazy(
  () => import('@presentation/Components/Apps/TerminalApp/TerminalApp'),
);
export const TerminalMenuBar = lazy(() =>
  import('@presentation/Components/Apps/TerminalApp/TerminalMenuBar').then(m => ({
    default: m.TerminalMenuBar,
  })),
) as MenuBarComponent;
export const CodeServerApp = lazy(
  () => import('@presentation/Components/Apps/CodeServerApp/CodeServerApp'),
);

// POC apps - stay in src/
export const WelcomeApp = lazy(() => import('@presentation/Components/Apps/WelcomeApp/WelcomeApp'));
export const LinkedinApp = lazy(
  () => import('@presentation/Components/Apps/LinkekinApp/LinkedinApp'),
);
export const GithubApp = lazy(() => import('@presentation/Components/Apps/GithubApp/GithubApp'));
export const DosEmulatorApp = lazy(
  () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
);
