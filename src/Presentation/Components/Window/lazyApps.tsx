import { lazy } from 'react';
import type { MenuBarComponent } from '@/Shared/Interfaces/IWindowContentProps';

export const CalendarApp = lazy(
  () => import('@presentation/Components/Apps/CalendarApp/CalendarApp'),
);
export const StorybookApp = lazy(
  () => import('@presentation/Components/Apps/StorybookApp/StorybookApp'),
);
export const DeviceInfoApp = lazy(
  () => import('@presentation/Components/Apps/DeviceInfoApp/DeviceInfoApp'),
);
export const LinkedinApp = lazy(
  () => import('@presentation/Components/Apps/LinkekinApp/LinkedinApp'),
);
export const GithubApp = lazy(() => import('@presentation/Components/Apps/GithubApp/GithubApp'));
export const DosEmulatorApp = lazy(
  () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
);
export const MenuEditApp = lazy(
  () => import('@presentation/Components/Apps/MenuEditApp/MenuEditApp'),
);
export const NotesApp = lazy(() => import('@presentation/Components/Apps/NotesApp/NotesApp'));

export const NotesMenuBar = lazy(() =>
  import('@presentation/Components/Apps/NotesApp/NotesMenuBar').then(m => ({
    default: m.NotesMenuBar,
  })),
) as MenuBarComponent;

export const MenuEditMenuBar = lazy(() =>
  import('@presentation/Components/Apps/MenuEditApp/MenuEditMenuBar').then(m => ({
    default: m.MenuEditMenuBar,
  })),
) as MenuBarComponent;

export const TerminalApp = lazy(
  () => import('@presentation/Components/Apps/TerminalApp/TerminalApp'),
);

export const TerminalMenuBar = lazy(() =>
  import('@presentation/Components/Apps/TerminalApp/TerminalMenuBar').then(m => ({
    default: m.TerminalMenuBar,
  })),
) as MenuBarComponent;
