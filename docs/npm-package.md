# NPM Package Integration Guide

This guide explains how to use `@fde-desktop/fde-core` to build your own desktop environment application.

## Installation

```bash
npm install @fde-desktop/fde-core react react-dom
```

## Quick Start

### 1. Install Dependencies

```bash
npm install @fde-desktop/fde-core react react-dom zustand @mantine/core @mantine/hooks framer-motion
```

### 2. Import Styles

```tsx
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
// Or import from the package if bundled
```

### 3. Basic Usage with FdeDesktop

The simplest way to use the library is with the `FdeDesktop` component:

```tsx
import { FdeDesktop, type AppRegistryEntry } from '@fde-desktop/fde-core';

// Define your custom apps
const myApps: Record<string, AppRegistryEntry> = {
  'my-app': {
    component: MyCustomApp,
    appName: 'My App',
  },
};

function App() {
  return <FdeDesktop customApps={myApps}>{/* Your desktop content */}</FdeDesktop>;
}
```

### Core Apps vs Custom Apps

**Core Apps** come bundled with the library and are loaded automatically:

- Files, Settings, PDF Viewer, Image Viewer
- Uploader, Create Item, Notes, Calendar
- Menu Editor, Device Info

**Custom Apps** are apps you define and pass to `FdeDesktop`:

```tsx
import type { AppRegistryEntry, MenuBarComponent } from '@fde-desktop/fde-core';

const MyCustomApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  return <div>My App Content</div>;
};

const MyCustomMenuBar: MenuBarComponent = ({ windowId }) => {
  return <div>My Menu Bar</div>;
};

const userApps: Record<string, AppRegistryEntry> = {
  'my-app': {
    component: MyCustomApp,
    appName: 'My App',
    // Optional menu bar
    MenuBarComponent: MyCustomMenuBar,
    // Optional lazy loading
    isLazy: false,
  },
};
```

### Initialization Order

When you use `FdeDesktop`, it handles initialization automatically:

1. **Mount**: `FdeDesktop` mounts
2. **Core Apps**: `initCoreRegistry()` loads core apps asynchronously
3. **User Apps**: `registerComponents(customApps)` merges your apps
4. **Render**: Desktop renders with merged app registry

## Core Concepts

### App Registry

Apps are managed through a registry system:

```typescript
import { getAppComponent, getMenuBarComponent, isLazyApp, getAppName } from '@fde-desktop/fde-core';

// Get app component by ID
const AppComponent = getAppComponent('files');

// Get menu bar component (optional)
const MenuBar = getMenuBarComponent('files');

// Check if app is lazy-loaded
const lazy = isLazyApp('notepad');

// Get display name
const name = getAppName('files'); // 'Files'
```

### Stores (Zustand)

Access desktop state via stores:

```typescript
import { useDesktopStore, useSettingsStore, useCustomAppStore } from '@fde-desktop/fde-core';

// Desktop state
const { windows, openWindow, closeWindow, icons, fsNodes } = useDesktopStore();

// Settings
const { wallpaper, theme, language } = useSettingsStore();

// Custom apps (Docker)
const { customApps, registerApp } = useCustomAppStore();
```

### Runtime Detection

Detect the current runtime environment:

```typescript
import { getRuntime, isDocker, isBrowser, isElectron, isDev } from '@fde-desktop/fde-core';

if (isDocker()) {
  // Docker-specific logic
  // API calls available
}

if (isBrowser()) {
  // Browser-only logic
  // IndexedDB storage
}

if (isElectron()) {
  // Electron-specific
}
```

### File System

The package provides file system adapters:

```typescript
import { IndexedDBFileSystem, DockerFileSystemAdapter } from '@fde-desktop/fde-core';

// IndexedDB (browser-only)
const fs = new IndexedDBFileSystem();
await fs.initialize();

// Docker (API-based)
const dockerFs = new DockerFileSystemAdapter();
```

### Creating Window Components

Define window content components:

```typescript
import type { WindowContentProps } from '@fde-desktop/fde-core';

const MyWindow: FC<WindowContentProps> = ({ window, notifyReady }) => {
  // window.id - unique window ID
  // window.title - window title
  // window.contentData - custom data passed when opening

  useEffect(() => {
    // Call notifyReady when component is ready
    notifyReady?.({ customData: 'value' });
  }, []);

  return <div>My Window Content</div>;
};
```

### Types

All types are exported:

```typescript
import type {
  AppRegistryEntry,
  AppComponent,
  WindowEntity,
  WindowInput,
  FileNode,
  FolderNode,
  IFileSystem,
} from '@fde-desktop/fde-core';
```

## UI Components

The package exports ready-to-use components:

```typescript
import {
  Desktop,
  DesktopIcon,
  Window,
  Taskbar,
  Launcher,
  ContextMenu,
  CreateItemContextMenu,
} from '@fde-desktop/fde-core';
```

## Hooks

Available hooks:

```typescript
import {
  useOpenApp, // Open an app by ID
  useNotifications, // Show notifications
  useSystemTheme, // Get system theme
  useClock, // Timer/clock
  useContextMenu, // Context menu management
  useDeviceDetection, // Device info
  useDownload, // File download
  useCustomAppLifecycle, // Custom app lifecycle
} from '@fde-desktop/fde-core';
```

## Domain Entities

Use entity factories:

```typescript
import { createWindow, createDesktopIcon, createLauncherFolder } from '@fde-desktop/fde-core';

const window = createWindow({
  title: 'My Window',
  appId: 'my-app',
  x: 100,
  y: 100,
  width: 800,
  height: 600,
});

const icon = createDesktopIcon({
  appId: 'myapp',
  x: 50,
  y: 50,
  name: 'My App',
});
```

## Constants

Predefined constants:

```typescript
import {
  DEFAULT_WINDOW_DIMENSIONS,
  DEFAULT_FDE_THEME,
  ICON_COLUMN_WIDTH,
  ICON_ROW_HEIGHT,
  TASKBAR_HEIGHT,
  DEFAULT_VIEWPORT_WIDTH,
  DEFAULT_VIEWPORT_HEIGHT,
  ANIMATION_DURATION,
} from '@fde-desktop/fde-core';
```

## i18n

The package includes i18n setup:

```typescript
import { i18n } from '@fde-desktop/fde-core';

// Use with react-i18next
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  return <span>{t('key')}</span>;
}
```

## Utilities

Helper functions:

```typescript
import {
  uuid, // Generate UUID
  formatBytes, // Format bytes to human-readable
  getMimeTypeFromExtension,
  getFileExtension,
  sortNodes, // Sort file nodes
  buildBreadcrumbs, // Build breadcrumb path
  isNewerVersion, // Compare version strings
  clearBrowserData, // Clear browser storage
} from '@fde-desktop/fde-core';
```

## Docker Integration

For Docker-based deployments:

```typescript
import {
  DockerFileSystemAdapter,
  FdeApiAdapter,
  useCustomAppLifecycle,
} from '@fde-desktop/fde-core';

// Initialize FDE API
const api = FdeApiAdapter;

// File system
const dockerFs = new DockerFileSystemAdapter();

// Custom app lifecycle management
useCustomAppLifecycle();
```

## License

MIT
