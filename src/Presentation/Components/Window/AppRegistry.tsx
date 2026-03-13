import type { FC } from 'react';
import type {
  WindowContentProps,
  MenuBarBuilder,
  MenuBarComponent,
} from '@/Shared/Interfaces/IWindowContentProps';

import CalendarApp from '@presentation/Components/Apps/CalendarApp/CalendarApp';
import FilesApp from '@presentation/Components/Apps/FilesApp/FilesApp';
import PdfApp from '@presentation/Components/Apps/PdfApp/PdfApp';
import { PdfMenuBar } from '@presentation/Components/Apps/PdfApp/PdfMenuBar';
import StorybookApp from '@presentation/Components/Apps/StorybookApp/StorybookApp';
import ImageViewerApp from '@presentation/Components/Apps/ImageViewerApp/ImageViewerApp';
import { ImageViewerMenuBar } from '@presentation/Components/Apps/ImageViewerApp/ImageViewerMenuBar';
import NotesApp from '@presentation/Components/Apps/NotesApp/NotesApp';
import { NotesMenuBar } from '@presentation/Components/Apps/NotesApp/NotesMenuBar';
import SettingsApp from '@presentation/Components/Apps/SettingsApp/SettingsApp';
import { SettingsMenuBar } from '@presentation/Components/Apps/SettingsApp/SettingsMenuBar';
import LinkedinApp from '@presentation/Components/Apps/LinkekinApp/LinkedinApp';
import GithubApp from '@presentation/Components/Apps/GithubApp/GithubApp';
import DosEmulatorApp from '@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp';
import UploaderApp from '@presentation/Components/Apps/UploaderApp/UploaderApp';
import CreateItemApp from '@presentation/Components/Shared/CreateItemApp/CreateItemApp';
import DeviceInfoApp from '@presentation/Components/Apps/DeviceInfoApp/DeviceInfoApp';
import WelcomeApp from '@presentation/Components/Apps/WelcomeApp';
import MenuEditApp from '@presentation/Components/Apps/MenuEditApp/MenuEditApp';
import { MenuEditMenuBar } from '@presentation/Components/Apps/MenuEditApp/MenuEditMenuBar';
import AppEmptyState from '@presentation/Components/Shared/AppEmptyState/AppEmptyState';

type AppComponent = FC<WindowContentProps>;

interface AppRegistryEntry {
  component: AppComponent;
  buildMenuBar?: MenuBarBuilder;
  MenuBarComponent?: MenuBarComponent;
}

const registry: Record<string, AppRegistryEntry> = {
  welcome: {
    component: WelcomeApp,
  },
  calendar: {
    component: CalendarApp,
  },
  files: {
    component: FilesApp,
  },
  pdf: {
    component: PdfApp,
    MenuBarComponent: PdfMenuBar,
  },
  storybook: {
    component: StorybookApp,
  },
  'image-viewer': {
    component: ImageViewerApp,
    MenuBarComponent: ImageViewerMenuBar,
  },
  notepad: {
    component: NotesApp,
    MenuBarComponent: NotesMenuBar,
  },
  createItem: {
    component: CreateItemApp,
  },
  terminal: {
    component: () => <AppEmptyState />,
  },
  settings: {
    component: SettingsApp,
    MenuBarComponent: SettingsMenuBar,
  },
  linkedin: {
    component: LinkedinApp,
  },
  github: {
    component: GithubApp,
  },
  'dos-emulator': {
    component: DosEmulatorApp,
  },
  doom: {
    component: DosEmulatorApp,
  },
  uploader: {
    component: UploaderApp,
  },
  'device-info': {
    component: DeviceInfoApp,
  },
  menuedit: {
    component: MenuEditApp,
    MenuBarComponent: MenuEditMenuBar,
  },
};

export const getAppComponent = (content: string): AppComponent => {
  return registry[content]?.component ?? AppEmptyState;
};

export const getMenuBarBuilder = (content: string): MenuBarBuilder | undefined => {
  return registry[content]?.buildMenuBar;
};

export const getMenuBarComponent = (content: string): MenuBarComponent | undefined => {
  return registry[content]?.MenuBarComponent;
};
