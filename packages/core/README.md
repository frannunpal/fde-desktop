# @frannunpal/fde-core

Core library for building FDE Desktop environments. This package provides the essential components, hooks, stores, types, and utilities to create desktop-like applications in React.

## Installation

```bash
npm install @frannunpal/fde-core react react-dom
# or
yarn add @frannunpal/fde-core react react-dom
# or
bun add @frannunpal/fde-core react react-dom
```

## Peer Dependencies

- `react` ^19.0.0
- `react-dom` ^19.0.0

## Exports

### Apps (Core Apps)

```typescript
import {
  FilesApp,
  SettingsApp,
  NotepadApp,
  ImageViewerApp,
  PdfApp,
  UploaderApp,
  MenuEditApp,
  DeviceInfoApp,
  CalendarApp,
  CORE_APPS,
  CORE_APP_IDS,
} from '@frannunpal/fde-core';
```

### Stores

```typescript
import {
  useDesktopStore,
  useSettingsStore,
  useCustomAppStore,
  useAppTempMemoryStore,
} from '@frannunpal/fde-core';
```

### Hooks

```typescript
import {
  useOpenApp,
  useFdeApi,
  useNotifications,
  useSystemTheme,
  useClock,
  useCustomAppHMR,
  // ... more hooks
} from '@frannunpal/fde-core';
```

### Types & Interfaces

```typescript
import type {
  AppEntry,
  WindowEntity,
  FSNode,
  DesktopIconInput,
  IFileSystem,
  // ... more types
} from '@frannunpal/fde-core';
```

### Utilities

```typescript
import {
  getRuntime,
  isDocker,
  isBrowser,
  uuid,
  formatBytes,
  // ... more utilities
} from '@frannunpal/fde-core';
```

### Constants

```typescript
import {
  CORE_APPS,
  EXTRA_APPS,
  DEFAULT_WINDOW_DIMENSIONS,
  DEFAULT_THEME_COLORS,
  ICON_COLUMN_WIDTH,
  TASKBAR_HEIGHT,
  // ... more constants
} from '@frannunpal/fde-core';
```

## Core Apps

The following apps are included in `CORE_APPS`:

| App ID         | Name         | Description            |
| -------------- | ------------ | ---------------------- |
| `files`        | FilesApp     | File browser           |
| `settings`     | Settings     | System settings        |
| `notepad`      | Notepad      | Text editor (Tiptap)   |
| `image-viewer` | Image Viewer | Image viewer           |
| `pdf`          | PDF Viewer   | PDF viewer             |
| `uploader`     | Uploader     | File uploader          |
| `device-info`  | Device Info  | System information     |
| `calendar`     | Calendar     | Calendar widget        |
| `menuedit`     | MenuEdit     | Launcher folder editor |

## Runtime Detection

```typescript
import { getRuntime, isDocker, isBrowser, isElectron, isDev } from '@frannunpal/fde-core';

const runtime = getRuntime(); // 'docker' | 'browser' | 'electron'

if (isDocker()) {
  // Docker-specific code
}

if (isBrowser()) {
  // Browser-specific code
}
```

## Usage Example

```tsx
import { useDesktopStore, useOpenApp, FilesApp, CORE_APPS } from '@frannunpal/fde-core';

function MyDesktop() {
  const { windows, openWindow } = useDesktopStore();
  const openApp = useOpenApp();

  return (
    <div>
      <h1>My Desktop</h1>
      {CORE_APPS.map(app => (
        <button key={app.id} onClick={() => openApp(app)}>
          {app.icon} {app.name}
        </button>
      ))}
    </div>
  );
}
```

## Note on UI Components

This package exports core logic, hooks, stores, and types, but **does not include UI components**. The UI components in the main repo depend on static assets (images, wallpapers) specific to the host application.

For UI components, refer to the source code at:

- `src/Presentation/Components/DesktopArea/`
- `src/Presentation/Components/Window/`
- `src/Presentation/Components/Taskbar/`
- `src/Presentation/Components/Launcher/`

## License

APACHE Version 2.0
