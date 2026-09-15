---
title: NPM API Reference
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [npm, api]
sources: [raw/../docs/npm/api-reference.md]
---

# API Reference — @fde-desktop/fde-core

Complete reference for every symbol exported by the package.

---

## Components

### Main Component

#### `FdeDesktop`

```tsx
import { FdeDesktop, type FdeDesktopProps } from '@fde-desktop/fde-core';

function App() {
  return (
    <FdeDesktop
      customApps={userApps}
      defaultWallpaper={wallpaperUrl}
      initialApp="welcome"
      prefetchLoaders={[{ id: 'dos-emulator', loader: () => import('./DosEmulatorApp') }]}
    />
  );
}
```

### Desktop Components

#### `Desktop`

```tsx
import { Desktop } from '@fde-desktop/fde-core';
<Desktop>{/* Desktop icons */}</Desktop>;
```

#### `DesktopIcon`

```tsx
import { DesktopIcon } from '@fde-desktop/fde-core';
<DesktopIcon icon={icon} onDoubleClick={() => openApp(icon.appId)} />;
```

#### `Window`

Window component with drag/resize/minimize/maximize.

### System UI

| Component          | Description                     |
| ------------------ | ------------------------------- |
| `Taskbar`          | Taskbar with clock and buttons  |
| `Launcher`         | Start menu / app launcher       |
| `LanguageSelector` | Language selection dropdown     |
| `AppMenuBar`       | Menu bar component for apps     |
| `ContextMenu`      | Right-click context menu        |
| `TaskbarContextMenu` | Taskbar right-click menu      |

### Theme & Context Providers

```tsx
import { ThemeProvider, FdeProvider, AppReadyProvider } from '@fde-desktop/fde-core';

// Theme
const { theme, setTheme, toggleTheme } = useTheme();

// App-window communication
const { notifyReady, getContentData } = useAppReady();
```

### Registry Helpers

```tsx
import { initRegistry, getAppComponent, getMenuBarComponent, isLazyApp, getAppName, registerComponents } from '@fde-desktop/fde-core';
```

### Shared Components

```tsx
import {
  AppIcon, AppLoading, AppEmptyState, FileIcon,
  DirtyIndicator, CollapsibleSection, LanguageFlag,
  ColorPicker, FilePickerApp, FilePickerModal, FolderPicker,
  CreateItemApp, DownloadProgress, CustomAppLoader,
  ExternalLinkApp,
} from '@fde-desktop/fde-core';
```

---

## Apps

### Constants

| Export          | Type         | Description                         |
| --------------- | ------------ | ----------------------------------- |
| `CORE_APPS`     | `AppEntry[]` | All core apps                       |
| `CORE_APP_IDS`  | `string[]`   | App IDs for core apps               |
| `EXTRA_APPS`    | `AppEntry[]` | Host-app-only apps                  |
| `APPS`          | `AppEntry[]` | `CORE_APPS + EXTRA_APPS`            |
| `APP_IDS`       | `Record`     | All app ID constants keyed by name  |

### Core App Entries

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
| `TerminalApp`    | `terminal`     |
| `CodeServerApp`  | `code-server`  |

### Lazy Variants

```tsx
import { FilesAppLazy, NotesAppLazy, ImageViewerAppLazy, PdfAppLazy, SettingsAppLazy } from '@fde-desktop/fde-core';
```

### Menu Bar Components

```tsx
import { NotesMenuBar, SettingsMenuBar, PdfMenuBar, ImageViewerMenuBar, TerminalMenuBar } from '@fde-desktop/fde-core';
```

---

## Stores

### `useDesktopStore`

Main store for desktop state (Zustand, persisted as `fde-desktop`).

#### State

| Property               | Type                  | Description                  |
| ---------------------- | --------------------- | ---------------------------- |
| `windows`              | `WindowEntity[]`      | All open windows             |
| `icons`                | `DesktopIconEntity[]` | Desktop icons                |
| `fsNodes`              | `FSNode[]`            | Virtual file system nodes    |
| `clipboard`            | `ClipboardState`      | Copy/cut clipboard           |
| `contextMenu`          | `ContextMenuState`    | Context menu state           |
| `notifications`        | `TrayNotification[]`  | System notifications         |
| `launcherFolders`      | `LauncherFolder[]`    | Launcher folders             |

#### Window Actions

| Action                    | Signature                                                          |
| ------------------------- | ------------------------------------------------------------------ |
| `openWindow`              | `(input: WindowInput) => void`                                     |
| `closeWindow`             | `(id: string) => void`                                             |
| `minimizeWindow`          | `(id: string) => void`                                             |
| `maximizeWindow`          | `(id: string) => void`                                             |
| `focusWindow`             | `(id: string) => void`                                             |
| `moveWindow`              | `(id: string, x: number, y: number) => void`                       |
| `resizeWindow`            | `(id: string, w: number, h: number, x: number, y: number) => void` |
| `updateWindowContentData` | `(id: string, data: Record<string, unknown>) => void`              |

#### File System Actions

| Action         | Signature                                            |
| -------------- | ---------------------------------------------------- |
| `createFile`   | `(name, content, parentId?) => Promise<FileNode>`    |
| `createFolder` | `(name, parentId?) => Promise<FolderNode>`           |
| `deleteNode`   | `(id: string) => Promise<void>`                      |
| `renameNode`   | `(id: string, name: string) => Promise<void>`        |
| `moveNode`     | `(id: string, newParentId: string) => Promise<void>` |

#### Singleton exports

```typescript
import { fileSystem, resetFileSystem, resetWindowManager } from '@fde-desktop/fde-core';
```

---

### `useSettingsStore`

User preferences (persisted as `fde-desktop:settings`).

| Property            | Type                        | Description                |
| ------------------- | --------------------------- | -------------------------- |
| `wallpaper`         | `string \| null`            | Background image URL       |
| `font`              | `string`                    | Selected font family       |
| `fontSize`          | `number`                    | UI font size in px         |
| `animationDuration` | `number`                    | Framer Motion multiplier   |
| `theme`             | `Theme`                     | Current theme object       |
| `language`          | `SupportedLanguage`         | `'en'` \| `'es'`           |

Key actions: `setWallpaper`, `setFont`, `setFontSize`, `setThemeMode`, `toggleTheme`, `setLanguage`, `setAnimationDuration`.

---

### `useCustomAppStore`

Manages dynamic apps in Docker mode.

| Property / Action | Description                      |
| ----------------- | -------------------------------- |
| `customApps`      | Loaded custom app manifests      |
| `isLoading`       | Loading state                    |
| `loadCustomApps`  | Fetch from `/api/apps`           |
| `registerApp`     | Register a custom app at runtime |
| `unregisterApp`   | Remove a custom app              |

---

### `useAppTempMemoryStore`

Temporary snapshots for dirty-state tracking (persisted as `fde-desktop:appTempMemory`).

```typescript
const { setSnapshot, getSnapshot, clearSnapshot } = useAppTempMemoryStore.getState();
```

---

## Hooks

### App & Window

```typescript
const openApp = useOpenApp();
openApp('files');
openApp('notepad', { contentData: { initialContent: '# Hello' } });
```

### Notifications

```typescript
const { showNotification, hideNotification } = useNotifications();
const id = showNotification({ title: 'Done', message: '✓', type: 'success' });
hideNotification(id);
```

### System

| Hook                    | Returns                                     |
| ----------------------- | ------------------------------------------- |
| `useSystemTheme`        | `{ systemTheme: 'light' \| 'dark' }`        |
| `useClock`              | `{ time, date }` (updated every minute)     |
| `useDeviceDetection`    | `{ isMobile, isTablet, isDesktop }`         |
| `useAnimationDuration`  | `number` (seconds)                          |
| `useAdaptiveDimensions` | `{ width, height }` adjusted to viewport   |
| `useTaskbarHeight`      | `number` (px)                               |

### File System

```typescript
const { download, progress, isDownloading } = useDownload();
await download({ url: '/file.zip', filename: 'file.zip' });

const blobUrl = useResolvedUrl(file.url); // resolves idb:// URLs
```

### State

```typescript
const { isDirty, takeSnapshot } = useIsDirty({ snapshotRef, getCurrentState: () => content });
const { isOpen, toggle } = useCollapsible(defaultOpen);
const filtered = useSearchFilter(items, query, item => item.name);
```

### UI Setup (call once at root)

```typescript
useApplyFont();       // applies selected font to document.body
useLanguageSync();    // keeps i18next in sync with settings
useCustomAppHMR();    // enables HMR for Docker custom apps
```

### Icons

```typescript
const { icon } = useFcIcon('FcHome');
const { icon } = useFiIcon('FiFile');
const { icon } = useDynamicIcon('FcHome'); // tries fc → fi → vsc
```

---

## Domain Entities

```typescript
import { createWindow, createDesktopIcon, createLauncherFolder } from '@fde-desktop/fde-core';

const win = createWindow({ title: 'My Window', appId: 'my-app', x: 100, y: 100, width: 800, height: 600 });
const icon = createDesktopIcon({ appId: 'files', x: 20, y: 20, name: 'Files', fcIcon: 'FcFolder' });
const folder = createLauncherFolder({ name: 'Productivity', appIds: ['notepad', 'files'] });
```

---

## Types

```typescript
import type {
  AppEntry, WindowEntity, WindowContentProps,
  FSNode, FileNode, FolderNode, IFileSystem,
  AppMenuElement, AppRegistration, MenuBarBuilder,
  DesktopState, NotificationItem, TrayNotification, ClipboardState,
  CustomThemeColors,
} from '@fde-desktop/fde-core';
```

### `AppMenuElement`

Union type supporting: `menu`, `item`, `divider`, `switch`, `slider`, `select`, `number-input`, `text-input`, `dirty-indicator`.

---

## Infrastructure

### `IndexedDBFileSystem`

```typescript
import { IndexedDBFileSystem, fileSystem } from '@fde-desktop/fde-core';

const fs = new IndexedDBFileSystem();
await fs.initialize();
const folder = await fs.createFolder('Documents');
const file = await fs.createFile('notes.txt', 'Hello!', folder.id);
```

### `DockerFileSystemAdapter`

REST-based file system for Docker mode (uses `/api/fs/*`).

### `FdeApiAdapter`

`window.__FDE_API__` implementation for custom app communication.

---

## Utils

```typescript
import {
  generateUUID, uuidv4,
  getRuntime, isDocker, isBrowser, isTauri, isDev,
  formatBytes, getFileExtension, getMimeTypeFromExtension, getAppIdForMime,
  sortNodes, buildBreadcrumbs,
  isNewerVersion, clearBrowserData,
  waitForContainer, hashBlob,
} from '@fde-desktop/fde-core';

// Runtime detection
const runtime = getRuntime(); // 'browser' | 'docker' | 'tauri'

// Wait for DOM element (custom apps)
const container = await waitForContainer('app-container-my-app', 10000);
```

---

## Constants

```typescript
import {
  DEFAULT_WINDOW_DIMENSIONS, // { defaultWidth: 800, defaultHeight: 600, ... }
  TASKBAR_HEIGHT,            // 48
  ICON_COLUMN_WIDTH,         // 80
  BREAKPOINTS,               // { mobile: 480, tablet: 768, desktop: 1024 }
  ANIMATION_DURATION,        // 0.3 (seconds)
  AVAILABLE_FONTS,           // string[]
  APP_IDS,                   // Record<string, string>
  DEFAULT_LAUNCHER_FOLDERS,  // predefined folder definitions
  // animation helpers:
  createWindowVariants, windowVariants, panelVariants,
  randomWindowPosition, centerWindowPosition,
} from '@fde-desktop/fde-core';
```

---

## i18n

```typescript
import { i18n } from '@fde-desktop/fde-core';
```

Pre-configured `i18next` instance with `en` / `es` support and namespaces: `common`, `apps`, `settings`, `window`, `contextMenu`, `notifications`, `welcome`, `notes`.

## Related

- [[npm-installation]] — Installation guide
- [[npm-overview]] — Package overview
