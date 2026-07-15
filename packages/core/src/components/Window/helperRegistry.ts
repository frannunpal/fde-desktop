import { lazy } from 'react';
import type { FC } from 'react';
import type { WindowContentProps, MenuBarBuilder, MenuBarComponent } from '../../interfaces';
import {
  FilesAppLazy,
  NotesAppLazy,
  ImageViewerAppLazy,
  PdfAppLazy,
  MenuEditAppLazy,
  UploaderAppLazy,
  SettingsAppLazy,
  DeviceInfoAppLazy,
  CalendarAppLazy,
  CalculatorAppLazy,
  CreateItemAppLazy,
  WikiAppLazy,
  NotesMenuBarLazy,
  MenuEditMenuBarLazy,
  SettingsMenuBarLazy,
  PdfMenuBarLazy,
  ImageViewerMenuBarLazy,
} from './lazyApps';
import OnboardingEditorApp from '../Apps/OnboardingEditorApp/OnboardingEditorApp';

export type AppComponent = FC<WindowContentProps>;

export interface AppRegistryEntry {
  component?: AppComponent;
  loader?: () => Promise<{ default: AppComponent }>;
  menuBarLoader?: () => Promise<{ default: MenuBarComponent }>;
  buildMenuBar?: MenuBarBuilder;
  MenuBarComponent?: MenuBarComponent;
  isLazy?: boolean;
  appName?: string;
  // Window behavior props (same as AppEntry)
  singleWindow?: boolean;
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number | false;
  minHeight?: number | false;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  icon?: string;
  fcIcon?: string;
  iconUrl?: string;
  iconColor?: string;
}

// --- Runtime registry ---

let _registry: Record<string, AppRegistryEntry> | null = null;

const NULL_COMPONENT = (() => null) as AppComponent;

function resolveEntry(entry: AppRegistryEntry): AppRegistryEntry {
  return {
    ...entry,
    component: entry.component ?? (entry.loader ? (lazy(entry.loader) as AppComponent) : undefined),
    MenuBarComponent:
      entry.MenuBarComponent ??
      (entry.menuBarLoader ? (lazy(entry.menuBarLoader) as MenuBarComponent) : undefined),
  };
}

export function initRegistry(registry: Record<string, AppRegistryEntry>): void {
  _registry = {};
  for (const [key, entry] of Object.entries(registry)) {
    _registry[key] = resolveEntry(entry);
  }
}

export function getAppComponent(content: string): AppComponent {
  if (!_registry) {
    console.warn(`[AppRegistry] Registry not initialized, requested app: ${content}`);
    return NULL_COMPONENT;
  }
  const component = _registry[content]?.component;
  if (!component) {
    console.warn(`[AppRegistry] App not found: ${content}`);
    return NULL_COMPONENT;
  }
  return component;
}

export function getMenuBarBuilder(content: string): MenuBarBuilder | undefined {
  return _registry?.[content]?.buildMenuBar;
}

export function getMenuBarComponent(content: string): MenuBarComponent | undefined {
  return _registry?.[content]?.MenuBarComponent;
}

export function isLazyApp(content: string): boolean {
  return _registry?.[content]?.isLazy ?? false;
}

export function getAppName(content: string): string | undefined {
  return _registry?.[content]?.appName;
}

export function getRegistryEntry(content: string): AppRegistryEntry | undefined {
  return _registry?.[content];
}

export function registerComponents(entries: Record<string, AppRegistryEntry>): void {
  if (!_registry) _registry = {};
  for (const [key, entry] of Object.entries(entries)) {
    _registry[key] = resolveEntry(entry);
  }
}

// --- Core apps registry ---

export const CORE_REGISTRY: Record<string, AppRegistryEntry> = {};

export function initCoreRegistry(): void {
  const entries: Record<string, AppRegistryEntry> = {
    files: {
      component: FilesAppLazy as AppComponent,
      appName: 'Files',
      isLazy: true,
    },
    settings: {
      component: SettingsAppLazy as AppComponent,
      MenuBarComponent: SettingsMenuBarLazy as MenuBarComponent,
      appName: 'Settings',
      isLazy: true,
    },
    pdf: {
      component: PdfAppLazy as AppComponent,
      MenuBarComponent: PdfMenuBarLazy as MenuBarComponent,
      appName: 'PDF',
      isLazy: true,
    },
    'image-viewer': {
      component: ImageViewerAppLazy as AppComponent,
      MenuBarComponent: ImageViewerMenuBarLazy as MenuBarComponent,
      appName: 'Image Viewer',
      isLazy: true,
    },
    uploader: {
      component: UploaderAppLazy as AppComponent,
      appName: 'Uploader',
      isLazy: true,
    },
    createItem: {
      component: CreateItemAppLazy as AppComponent,
      appName: 'Create Item',
      isLazy: true,
    },
    'device-info': {
      component: DeviceInfoAppLazy as AppComponent,
      appName: 'Device Info',
      isLazy: true,
    },
    menuedit: {
      component: MenuEditAppLazy as AppComponent,
      MenuBarComponent: MenuEditMenuBarLazy as MenuBarComponent,
      appName: 'Menu Editor',
      isLazy: true,
    },
    notepad: {
      component: NotesAppLazy as AppComponent,
      MenuBarComponent: NotesMenuBarLazy as MenuBarComponent,
      appName: 'Notepad',
      isLazy: true,
    },
    calendar: {
      component: CalendarAppLazy as AppComponent,
      appName: 'Calendar',
      isLazy: true,
    },
    calculator: {
      component: CalculatorAppLazy as AppComponent,
      appName: 'Calculator',
      isLazy: true,
    },
    wiki: {
      component: WikiAppLazy as AppComponent,
      appName: 'Wiki',
      isLazy: true,
    },
    'onboarding-editor': {
      component: OnboardingEditorApp as AppComponent,
      appName: 'Onboarding Editor',
      singleWindow: true,
      canMaximize: true,
      defaultWidth: 900,
      defaultHeight: 700,
      minWidth: 700,
      minHeight: 500,
      alwaysOnTop: true,
      icon: '✏️',
      fcIcon: 'FcFeedback',
    },
  };

  Object.assign(CORE_REGISTRY, entries);
  registerComponents(entries);
}
