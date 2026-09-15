---
title: NPM API Reference
created: 2026-04-24
updated: 2026-04-24
type: reference
tags: [npm, api, reference, exports]
sources: [raw/../docs/npm/api-reference.md]
---

# API Reference — @fde-desktop/fde-core

Complete reference for every symbol exported by the package.

---

## Components

The package exports ready-to-use UI components for building desktop environments.

### Main Component

#### `FdeDesktop`

The main wrapper component that initializes the desktop environment and handles core app registration:

```tsx
import { FdeDesktop, type FdeDesktopProps } from '@fde-desktop/fde-core';

function App() {
  return (
    <FdeDesktop
      customApps={userApps} // Optional: custom apps
      defaultWallpaper={wallpaperUrl} // Optional: default wallpaper URL
      initialApp="welcome" // Optional: app ID to open on start
      prefetchLoaders={[
        // Optional: preload lazy apps
        { id: 'dos-emulator', loader: () => import('./DosEmulatorApp') },
      ]}
    >
      {/* Optional: custom desktop content */}
    </FdeDesktop>
  );
}
```

### Desktop Components

#### `Desktop`

The main desktop area that displays icons and windows:

```tsx
import { Desktop, type DesktopProps } from '@fde-desktop/fde-core';

<Desktop>{/* Desktop icons */}</Desktop>;
```

#### `DesktopIcon`

Individual desktop icon component:

```tsx
import { DesktopIcon, type DesktopIconProps } from '@fde-desktop/fde-core';

<DesktopIcon icon={icon} onDoubleClick={() => openApp(icon.appId)} />;
```

#### `Window`

Window component with drag/resize/minimize/maximize:

```tsx
import { Window } from '@fde-desktop/fde-core';

<Window window={win}>{/* Content rendered by app registry */}</Window>;
```

### System UI

#### `Taskbar`

Taskbar with clock and window buttons:

```tsx
import { Taskbar } from '@fde-desktop/fde-core';

<Taskbar />;
```

#### `Launcher`

Start menu / app launcher:

```tsx
import { Launcher } from '@fde-desktop/fde-core';

<Launcher />;
```

#### `LanguageSelector`

Language selection dropdown:

```tsx
import { LanguageSelector } from '@fde-desktop/fde-core';

<LanguageSelector />;
```

### Menu Components

#### `AppMenuBar`

Menu bar component for apps:

```tsx
import { AppMenuBar } from '@fde-desktop/fde-core';

<AppMenuBar windowId={windowId} />;
```

#### `ContextMenu`

Right-click context menu:

```tsx
import { ContextMenu, CreateItemContextMenu, TaskbarContextMenu } from '@fde-desktop/fde-core';

<ContextMenu items={items} position={position} />
<CreateItemContextMenu />
<TaskbarContextMenu />
```

### Theme Components

#### `ThemeProvider`

Theme context provider:

```tsx
import { ThemeProvider, useTheme, DEFAULT_FDE_THEME } from '@fde-desktop/fde-core';

<ThemeProvider>
  <App />
</ThemeProvider>;

// Access theme in components
const { theme, setTheme, toggleTheme } = useTheme();
```

### Context Providers

#### `FdeProvider`

Global FDE context provider:

```tsx
import { FdeProvider, useFdeContext } from '@fde-desktop/fde-core';

<FdeProvider>
  <App />
</FdeProvider>;

// Access context
const api = useFdeContext();
```

#### `AppReadyProvider`

Context for app-window communication:

```tsx
import { AppReadyProvider, useAppReady } from '@fde-desktop/fde-core';

<AppReadyProvider windowId={windowId}>
  <MyApp />
</AppReadyProvider>;

// In app component
const { notifyReady, getContentData } = useAppReady();
```

### Registry Helpers

App registry functions for managing core and custom apps:

```tsx
import {
  initRegistry,
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
  registerComponents,
  CORE_REGISTRY,
} from '@fde-desktop/fde-core';

// Initialize core registry (called by FdeDesktop)
initRegistry();

// Get app component
const AppComponent = getAppComponent('files');

// Get menu bar component
const MenuBar = getMenuBarComponent('notepad');

// Check if app is lazy-loaded
const lazy = isLazyApp('notepad'); // true

// Get app display name
const name = getAppName('files'); // 'Files'

// Register custom apps
registerComponents(userApps);
```

### Shared Components

#### App UI Components

```tsx
import {
  AppIcon, // App icon display
  AppLoading, // Loading spinner
  AppEmptyState, // Empty state placeholder
  FileIcon, // File/folder icon
  DirtyIndicator, // Unsaved changes indicator
  CollapsibleSection, // Collapsible folder/section
  LanguageFlag, // SVG flag for language selection
  PortraitWarning, // Mobile portrait warning
} from '@fde-desktop/fde-core';
```

---

## Apps

### Constants

| Export          | Type         | Description                               |
| --------------- | ------------ | ----------------------------------------- |
| `CORE_APPS`     | `AppEntry[]` | Array of all core apps                    |
| `CORE_APP_IDS`  | `string[]`   | App IDs for core apps                     |
| `EXTRA_APPS`    | `AppEntry[]` | Host-app-only apps (reference only)       |
| `EXTRA_APP_IDS` | `string[]`   | App IDs for extra apps                    |
| `APPS`          | `AppEntry[]` | Combined array (`CORE_APPS + EXTRA_APPS`) |
| `APP_IDS`       | `Record`     | All app ID constants keyed by name        |

### Individual App Entries

All of these are `AppEntry` objects with `id`, `name`, `icon`, `fcIcon`, `defaultWidth`, `defaultHeight`, etc.

| Export           | App ID         |
| ---------------- | -------------- |
| `FilesApp`       | `files`        |
| `SettingsApp`    | `settings`     |
| `NotepadApp`     | `notepad`      |
| `ImageViewerApp` | `image-viewer` |
| `PdfApp`         | `pdf`          |
| `UploaderApp`    | `uploader`     |
| `MenuEditApp`    | `menuedit`     |
| `DeviceInfoApp`  | `device-info`  |
| `CalendarApp`    | `calendar`     |
| `CalculatorApp`  | `calculator`   |
| `TerminalApp`    | `terminal`     |
| `CodeServerApp`  | `code-server`  |

> **Note**: Core apps also export React components under the same names. These components accept `WindowContentProps`.

### Lazy App Components

For code-splitting, use the lazy variants:

```tsx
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
  CreateItemAppLazy,
} from '@fde-desktop/fde-core';
```

---

## Stores

### `useDesktopStore`

Main store for desktop state. Uses Zustand with `persist` middleware (key: `fde-desktop`).

```typescript
import { useDesktopStore } from '@fde-desktop/fde-core';
```

#### State

| Property               | Type                  | Description                            |
| ---------------------- | --------------------- | -------------------------------------- |
| `windows`              | `WindowEntity[]`      | All open windows                       |
| `icons`                | `DesktopIconEntity[]` | Desktop icons                          |
| `fsNodes`              | `FSNode[]`            | Virtual file system nodes              |
| `clipboard`            | `ClipboardState`      | Copy/cut clipboard                     |
| `filesCurrentFolderId` | `string \| null`      | Active folder in Files app             |
| `contextMenu`          | `ContextMenuState`    | Context menu (position, items, target) |
| `notifications`        | `TrayNotification[]`  | System notifications                   |
| `launcherFolders`      | `LauncherFolder[]`   | Launcher folders (predefined + custom) |

#### Window Actions

| Action                    | Signature                                                          |
| ------------------------- | ------------------------------------------------------------------ |
| `openWindow`              | `(input: WindowInput) => void`                                     |
| `closeWindow`             | `(id: string) => void`                                             |
| `minimizeWindow`          | `(id: string) => void`                                             |
| `maximizeWindow`          | `(id: string) => void`                                             |
| `restoreWindow`           | `(id: string) => void`                                             |
| `focusWindow`             | `(id: string) => void`                                             |
| `moveWindow`              | `(id: string, x: number, y: number) => void`                       |
| `resizeWindow`            | `(id: string, w: number, h: number, x: number, y: number) => void` |
| `updateWindowContentData` | `(id: string, data: Record<string, unknown>) => void`              |

---

### `useSettingsStore`

User preferences and theme. Persisted to `localStorage` under `fde-desktop:settings`.

```typescript
import { useSettingsStore } from '@fde-desktop/fde-core';
```

#### State

| Property            | Type                        | Description                        |
| ------------------- | --------------------------- | ---------------------------------- |
| `wallpaper`         | `string \| null`            | Background image URL               |
| `wallpaperModule`   | `string`                    | Wallpaper module ID                |
| `launcherIcon`      | `string`                    | Icon name for the start button     |
| `font`              | `string`                    | Selected font family               |
| `downloadedFonts`   | `string[]`                  | Downloaded Google Fonts            |
| `fontSize`          | `number`                    | UI font size in px                 |
| `animationDuration` | `number`                    | Framer Motion duration multiplier  |
| `theme`             | `Theme`                     | Current theme object               |
| `themeSetManually`  | `boolean`                   | Whether user overrode system theme |
| `customThemeColors` | `CustomThemeColors \| null` | Custom color overrides             |
| `language`          | `SupportedLanguage`         | UI language (`'en'` \| `'es'`)     |

#### Actions

| Action                 | Signature                                     |
| ---------------------- | --------------------------------------------- |
| `setWallpaper`         | `(url: string \| null) => void`               |
| `setFont`              | `(font: string) => void`                      |
| `setFontSize`          | `(size: number) => void`                      |
| `setThemeMode`         | `(mode: ThemeMode) => void`                   |
| `toggleTheme`          | `() => void`                                  |
| `setThemeAutomatic`    | `() => void`                                  |
| `applySystemTheme`     | `(mode: ThemeMode) => void`                   |
| `setCustomThemeColors` | `(colors: CustomThemeColors \| null) => void` |
| `setLanguage`          | `(lang: SupportedLanguage) => void`           |
| `markFontDownloaded`   | `(fontName: string) => void`                  |
| `setAnimationDuration` | `(duration: number) => void`                  |

---

### `useCustomAppStore`

Manages custom (dynamic) apps loaded at runtime in Docker mode.

```typescript
import { useCustomAppStore } from '@fde-desktop/fde-core';
```

| Property / Action | Description                      |
| ----------------- | -------------------------------- |
| `customApps`      | Loaded custom app manifests      |
| `isLoading`       | Whether apps are being loaded    |
| `error`           | Error state if loading failed    |
| `loadCustomApps`  | Fetch manifests from `/api/apps` |
| `registerApp`     | Register a custom app at runtime |
| `unregisterApp`   | Remove a custom app              |

---

## Hooks

```typescript
import { useOpenApp, useNotifications, ... } from '@fde-desktop/fde-core';
```

### `useOpenApp`

Open an app by ID. Returns a function:

```typescript
const openApp = useOpenApp();

openApp('files');
openApp('notepad', { contentData: { initialContent: '# Hello' } });
openApp('pdf', { contentData: { src: 'https://example.com/file.pdf' } });
```

### `useNotifications`

```typescript
const { showNotification, hideNotification } = useNotifications();

const id = showNotification({
  title: 'Success',
  message: 'Done!',
  type: 'success', // 'success' | 'error' | 'info'
  fcIcon: 'FcCheckmark', // optional react-icons/fc icon
});

hideNotification(id);
```

### `useSystemTheme`

Detects the OS color scheme and keeps the settings store in sync if `themeSetManually` is false:

```typescript
const { systemTheme } = useSystemTheme(); // 'light' | 'dark'
```

### `useClock`

```typescript
const { time, date } = useClock(); // formatted strings updated every minute
```

### `useDeviceDetection`

```typescript
const { isMobile, isTablet, isDesktop, screenSize } = useDeviceDetection();
```

### `useDownload`

Stream an HTTP download with progress tracking:

```typescript
const { download, progress, isDownloading } = useDownload();

await download({ url: '/file.zip', filename: 'file.zip' });
// progress: { loaded: number, total: number, percent: number }
```

### `useResolvedUrl`

Resolves `idb://` URLs (files stored in IndexedDB) to temporary blob URLs for display:

```typescript
const blobUrl = useResolvedUrl(file.url); // null if not resolved yet
// Use blobUrl as <img src> or <a href>
```

### `useIsDirty`

Track unsaved changes by comparing current state against a snapshot:

```typescript
const { isDirty, takeSnapshot } = useIsDirty({
  snapshotRef, // React.MutableRefObject<string | null>
  getCurrentState: () => content,
  initialSnapshot: '',
  appId: win?.id, // for persistence across mounts
});
```

### `useFdeApi`

Access the `window.__FDE_API__` object (for custom apps running inside fde-desktop):

```typescript
const fde = useFdeApi();
fde?.openApp('files');
```

### Icon hooks

```typescript
// react-icons/fc
const { icon } = useFcIcon('FcHome');
const element = useFcIconElement('FcHome', { size: 24 });

// react-icons/fi (Feather)
const { icon } = useFiIcon('FiFile');

// react-icons/vsc (VS Code)
const { icon } = useVscIcon('VscFile');

// Generic (tries fc, then fi, then vsc)
const { icon } = useDynamicIcon('FcHome');
```

---

## Domain Entities

Factories for creating domain objects:

```typescript
import { createWindow, createDesktopIcon, createLauncherFolder } from '@fde-desktop/fde-core';
```

### `createWindow(input: WindowInput): WindowEntity`

```typescript
const win = createWindow({
  title: 'My Window',
  appId: 'my-app', // maps to AppRegistry
  x: 100,
  y: 100,
  width: 800,
  height: 600,
  contentData: { src: 'some-value' },
});
```

### `createDesktopIcon(input: DesktopIconInput): DesktopIconEntity`

```typescript
const icon = createDesktopIcon({
  appId: 'files',
  x: 20,
  y: 20,
  name: 'Files',
  fcIcon: 'FcFolder',
});
```

### `createLauncherFolder`

```typescript
const folder = createLauncherFolder({
  name: 'Productivity',
  appIds: ['notepad', 'files'],
  isPredefined: false,
});
```

---

## Types & Interfaces

```typescript
import type {
  AppEntry,
  WindowEntity,
  WindowContentProps,
  FSNode,
  FileNode,
  FolderNode,
  IFileSystem,
  AppMenuElement,
  AppRegistration,
  MenuBarBuilder,
  MenuBarComponentProps,
  DesktopState,
  NotificationItem,
  TrayNotification,
  ClipboardState,
  CustomThemeColors,
} from '@fde-desktop/fde-core';
```

### `AppEntry`

```typescript
interface AppEntry {
  id: string;
  name: string;
  icon: string; // emoji fallback
  fcIcon?: string; // react-icons/fc name
  defaultWidth: number;
  defaultHeight: number;
  minWidth?: number;
  minHeight?: number;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  hasContextMenu?: boolean;
}
```

### `WindowEntity`

```typescript
interface WindowEntity {
  id: string;
  title: string;
  content: string; // app ID
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  alwaysOnTop: boolean;
  contentData?: Record<string, unknown>;
  fcIcon?: string;
}
```

### `WindowContentProps`

```typescript
interface WindowContentProps {
  window?: WindowEntity;
  notifyReady?: (contentData?: Record<string, unknown>) => void;
}
```

---

## Infrastructure

### `IndexedDBFileSystem`

Browser-based file system persisted in IndexedDB:

```typescript
import { IndexedDBFileSystem } from '@fde-desktop/fde-core';

const fs = new IndexedDBFileSystem();
await fs.initialize();

const folder = await fs.createFolder('Documents');
const file = await fs.createFile('notes.txt', 'Hello!', folder.id);
const nodes = await fs.getAllNodes();
```

**Singleton**: The package also exports a pre-created singleton:

```typescript
import { fileSystem } from '@fde-desktop/fde-core';
```

### `DockerFileSystemAdapter`

REST-based file system for Docker mode (uses `/api/fs/*`):

```typescript
import { DockerFileSystemAdapter } from '@fde-desktop/fde-core';

const fs = new DockerFileSystemAdapter();
await fs.initialize();
```

### `FdeApiAdapter`

The global `window.__FDE_API__` implementation. Exposes window management, notifications, file system, and events to custom apps.

---

## Utils

```typescript
import {
  generateUUID,
  uuidv4, // UUID generation
  getRuntime,
  isDocker,
  isBrowser,
  isTauri,
  isDev, // runtime detection
  formatBytes, // '1.2 MB'
  getFileExtension, // 'pdf' from 'report.pdf'
  getMimeTypeFromExtension, // 'application/pdf'
  getAppIdForMime, // 'pdf' from 'application/pdf'
  sortNodes, // sort file system nodes
  buildBreadcrumbs, // [{ id, name }] path to a node
  isNewerVersion, // semver comparison
  clearBrowserData, // clear localStorage + IndexedDB
  waitForContainer, // poll for DOM element by ID
  getBaseUrl,
  resolveUrl, // base URL for API calls
  hashBlob, // SHA-256 hash a Blob
  getFourRandomColors, // generate 4 random hex colors
} from '@fde-desktop/fde-core';
```

### Runtime detection

```typescript
const runtime = getRuntime(); // 'browser' | 'docker' | 'tauri'

isDocker(); // window.__FDE_IN_DOCKER__ === true
isBrowser(); // runtime === 'browser'
isTauri(); // window.__TAURI__ !== undefined
isDev(); // import.meta.env.DEV
```

---

## Constants

```typescript
import {
  DEFAULT_WINDOW_DIMENSIONS, // { defaultWidth: 800, defaultHeight: 600, minWidth: 640, minHeight: 480 }
  DEFAULT_THEME_COLORS, // Default light/dark color palette
  ICON_COLUMN_WIDTH, // 80
  ICON_ROW_HEIGHT, // 80
  ICON_MARGIN, // 20
  TASKBAR_HEIGHT, // 48
  DEFAULT_VIEWPORT_WIDTH, // 1280
  DEFAULT_VIEWPORT_HEIGHT, // 720
  BREAKPOINTS, // { mobile: 480, tablet: 768, desktop: 1024 }
  ANIMATION_DURATION, // 0.3 (seconds)
  AVAILABLE_FONTS, // string[] of Google Font names
  FONT_STACKS, // Record<string, string> CSS font stacks
  GOOGLE_FONTS_HREF, // Google Fonts CDN base URL
  PRESET_COLORS, // string[] predefined color values
  PRESET_ICONS, // string[] predefined fc icon names
  DEFAULT_LAUNCHER_FOLDERS, // Predefined launcher folder definitions
  CUSTOM_APPS_FOLDER_ID, // ID for the custom apps folder
  APP_IDS, // Record<string, string> all app IDs
} from '@fde-desktop/fde-core';
```

---

## i18n

```typescript
import { i18n } from '@fde-desktop/fde-core';
```

Pre-configured `i18next` instance with:

- Languages: `en` (default), `es`
- Auto language detection via `i18next-browser-languagedetector`
- Namespaces: `common`, `apps`, `settings`, `window`, `contextMenu`, `notifications`, `welcome`, `notes`

Wrap your app with `I18nextProvider` from `react-i18next` and pass this instance.