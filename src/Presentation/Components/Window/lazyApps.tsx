import { lazy } from 'react';
import type { MenuBarComponent } from '@fde-desktop/fde-core';

// MenuBars from core (lazy loaded)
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

// User apps - stay in src/ (POC apps)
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
export const WelcomeApp = lazy(() => import('@presentation/Components/Apps/WelcomeApp/WelcomeApp'));
export const LinkedinApp = lazy(
  () => import('@presentation/Components/Apps/LinkekinApp/LinkedinApp'),
);
export const GithubApp = lazy(() => import('@presentation/Components/Apps/GithubApp/GithubApp'));
export const DosEmulatorApp = lazy(
  () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
);
