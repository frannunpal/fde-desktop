---
title: Architecture
created: 2026-04-24
updated: 2026-09-10
type: concept
tags: [architecture, hexagonal, react, typescript, zustand]
sources: [raw/../docs/architecture.md]
---

# Architecture

![Project Structure](../../assets/architecture-project-structure.svg)

This project is a virtual desktop in the browser, like those web-based desktop environments you might find on certain web services. The idea is simple: recreate the feeling of a real operating system inside Chrome or Firefox.

## The Tech Stack

Before diving into the details, here's what it's built with:

| Technology        | Why                                                                        |
| ----------------- | -------------------------------------------------------------------------- |
| **React 19**      | Latest React with improved concurrent features                             |
| **TypeScript**    | Window state is complex, types catch bugs before they hit production       |
| **react-rnd**     | 170k weekly downloads. Handles all the drag and resize math                |
| **Zustand**       | State management without the boilerplate. We're happy with it              |
| **Mantine v9**    | Pretty Components Without a Designer. Upgraded from v8 for latest features |
| **Framer Motion** | Animations that don't kill performance                                     |

## Project Structure Overview

This project has a **dual nature**: a reusable NPM package and an example application that consumes it.

```
fran-desktop/
├── packages/
│   └── core/                 # @fde-desktop/fde-core (npm package)
│       ├── src/
│       │   ├── components/   # UI components (Window, Desktop, Taskbar, etc.)
│       │   ├── apps/         # Core app exports (Files, Settings, etc.)
│       │   ├── domain/        # Entity factories (createWindow, etc.)
│       │   ├── infrastructure/ # Adapters (IndexedDB, Docker, etc.)
│       │   ├── stores/        # Zustand stores
│       │   ├── hooks/         # React hooks
│       │   ├── constants/     # App definitions, theme, layout
│       │   ├── types/         # TypeScript types
│       │   ├── interfaces/     # TypeScript interfaces
│       │   ├── i18n/          # Internationalization
│       │   ├── utils/         # Utility functions
│       │   └── index.ts       # Public API
│       └── package.json
│
└── src/                      # Example app (consumer of @fde-desktop/fde-core)
    ├── App.tsx               # Uses <FdeDesktop customApps={userApps} />
    ├── main.tsx              # React entry point
    ├── Presentation/
    │   └── Components/
    │       ├── Apps/
    │       │   ├── WelcomeApp/   # Personal portfolio app
    │       │   ├── LinkedinApp/  # LinkedIn link app
    │       │   ├── GithubApp/    # GitHub link app
    │       │   └── DosEmulatorApp/ # DOS game emulator
    │       └── Window/
    │           └── AppRegistry.tsx  # userApps definition
    ├── Infrastructure/
    │   └── Adapters/
    │       └── JsDosAdapter.ts  # DOS emulator adapter
    └── Shared/
        └── Testing/          # Test utilities
```

### `packages/core/` — The Library

The `packages/core/` directory contains `@fde-desktop/fde-core`, a standalone npm package. It exports:

- **UI Components**: `FdeDesktop`, `Desktop`, `Window`, `Taskbar`, `Launcher`, `AppMenuBar`, `ContextMenu`, etc.
- **Core Apps**: Files, Settings, Notepad, Image Viewer, PDF Viewer, Calendar, Terminal, VS Code
- **Stores**: Zustand stores for desktop, settings, custom apps
- **Hooks**: 30+ hooks for app management, notifications, icons, file system
- **Domain Entities**: Factories for creating windows, icons, folders
- **Infrastructure**: IndexedDB file system, Docker adapter, FDE API adapter
- **Types & Utils**: Full TypeScript support and utility functions

### `src/` — The Example App

The `src/` directory is **not** part of the npm package. It's a demonstration application that shows how to use `@fde-desktop/fde-core`:

- **WelcomeApp**: Personal portfolio (the "home" app)
- **LinkedinApp**, **GithubApp**: External link apps
- **DosEmulatorApp**: DOS game emulator using js-dos
- **AppRegistry**: Shows how to register custom apps

The example app connects to the core library via `App.tsx`:

```tsx
// src/App.tsx
import { FdeDesktop } from '@fde-desktop/fde-core';
import { userApps } from '@presentation/Components/Window/AppRegistry';

function App() {
  return (
    <FdeDesktop customApps={userApps} defaultWallpaper={defaultWallpaper} initialApp="welcome" />
  );
}
```

### How They Connect

1. `packages/core/` exports everything via `packages/core/src/index.ts`
2. `src/App.tsx` imports `FdeDesktop` and passes custom apps
3. Core apps (Files, Settings, etc.) are loaded automatically by `FdeDesktop`
4. Custom apps (Welcome, LinkedIn, GitHub) are registered via `customApps` prop

## Hexagonal Architecture (Ports & Adapters)

The project uses a simplified hexagonal architecture, balancing clean separation with practical simplicity:

```
Domain (pure entities/factories)
   ↓
Infrastructure (adapters: react-rnd, IndexedDB)
   ↓
Presentation (React components + Zustand stores)
```

### Domain Layer (`packages/core/src/domain/`)

Pure business entities live here. No external dependencies, no React, nothing. Just plain TypeScript factories:

- **Window.ts**: Factory for creating window entities
- **FileSystem.ts**: Factories for file system nodes (files and folders)
- **DesktopIcon.ts**: Factory for desktop icons
- **LauncherFolder.ts**: Factory for creating launcher folder entities (predefined and custom folders that organize apps in the Launcher)

### Application Layer (interfaces in `packages/core/src/interfaces/`)

Contains the interface contracts (ports) that adapters implement:

- **IWindowManager**: Interface for window operations
- **IFileSystem**: Interface for file system operations
- **IThemeProvider**: Interface for theme management

The use cases were intentionally removed as they added unnecessary indirection. The stores call adapters directly, keeping the architecture simple and practical.

### Infrastructure Layer (`packages/core/src/infrastructure/`)

The adapters that connect the real world with our logic:

**Adapters:**

- **WindowManagerAdapter.ts**: Implements `IWindowManager`. Manages the entire window lifecycle (open, close, minimize, maximize, focus, move, resize). Also handles the z-index strategy with alwaysOnTop.
- **IndexedDBFileSystem.ts**: Implements `IFileSystem`. Persists the file system and file blobs to IndexedDB. Supports seeding from a manifest, SHA-256 hash-based blob deduplication, and automatic migration from legacy localStorage data.
- **IndexedDBBlobStore.ts**: Low-level blob storage module. Handles raw `save()`, `load()`, `remove()`, `toBlobUrl()` operations on a dedicated IndexedDB database (`fde-desktop-blobs`). Files stored here are referenced via the `idb://` URL scheme.
- **LocalStorageFileSystem.ts**: Legacy `IFileSystem` implementation. Kept for backward compatibility — new installations use `IndexedDBFileSystem` by default.
- **DefaultThemeProvider.ts**: Implements `IThemeProvider`. Manages light/dark themes.
- **MantineThemeAdapter.ts**: Converts our custom Theme object to the format Mantine expects.
- **FdeApiAdapter.ts**: Provides the `__FDE_API__` interface for custom apps. Exposes window management, notifications, file system, and event APIs.
- **i18n.ts**: Internationalization configuration using react-i18next. Supports English and Spanish with automatic language detection.

**Loaders:**

- **jsDosLoader.ts**: Loads DOS game bundles for the DOS emulator app.

**Migration:**

- **migrateStorage.ts**: Handles migration of storage data between versions (e.g., localStorage to IndexedDB).

### Server Layer (`packages/core/src/server/`)

Bun server for Docker mode. Handles API requests and WebSocket connections for file system operations, terminal PTY, and hot module replacement.

**Entry Point:**

- **index.ts**: Main server using `Bun.serve()`. Routes requests to appropriate handlers.

**Routes:**

- **fs.ts**: REST API for file system operations (`GET/POST/DELETE /api/fs/*`). Binds `WORKSPACE_PATH` for Docker workspace.
- **fsWatcher.ts**: File watcher for custom app HMR. Monitors `apps/` directory for changes.
- **pty.ts**: WebSocket handler for terminal PTY. Provides shell access in Docker mode.
- **hmr.ts**: WebSocket handler for hot module replacement. Notifies connected clients when custom apps change.
- **codeServer.ts**: Manages code-server processes for the CodeServer app.

**API Endpoints:**

| Endpoint       | Method          | Description                               |
| -------------- | --------------- | ----------------------------------------- |
| `/api/fs/*`    | GET/POST/DELETE | File system operations                    |
| `/api/runtime` | GET             | Runtime info (docker, workspace, version) |
| `/api/shell`   | GET             | Available shells                          |
| `/api/pty`     | WebSocket       | Terminal PTY                              |
| `/api/hmr`     | WebSocket       | Hot reload for custom apps                |

### Presentation Layer (`packages/core/src/components/`)

This is where all the React stuff lives:

- **Components/**: UI components (Window, Taskbar, DesktopIcon, Apps, etc.)
  - **Taskbar/**: The bottom bar showing open windows and system controls
  - **TaskbarContextMenu/**: Right-click menu for taskbar items (window controls: minimize, maximize, restore, exit)
  - **Launcher/**: Start menu / app launcher with settings sections and collapsible folders
  - **Window/**: Draggable, resizable window component using react-rnd
    - **helperRegistry.ts**: Core app registry — `initCoreRegistry()` registers all built-in apps
    - **lazyApps.ts**: Lazy imports for all core app components
    - **AppReadyContext.tsx**: React context for app-window communication
    - **useAppReady.ts**: Hook to access notifyReady and getContentData from context
  - **DesktopIcon/**: Icons on the desktop that open apps
  - **PortraitWarning/**: Warning overlay for portrait orientation on mobile devices
  - **Apps/**: Built-in applications (Welcome, Files, Terminal, Settings, Notes/Notepad, PDF Viewer, Image Viewer, Calendar, Storybook, Uploader, DOS Emulator, MenuEdit, CodeServer)
  - **Shared/**: Reusable components
    - **AppIcon/**: App icon component
    - **AppLoading/**: Loading spinner for lazy-loaded apps
    - **AppEmptyState/**: Empty state component for apps
    - **BiIcon/**: BoxIcons loader component
    - **VscIcon/**: VSCode icon wrapper component
    - **CollapsibleSection/**: Collapsible folder/app sections
    - **ColorPicker/**, **IconColorPicker/**: Color picker components
    - **CreateItemApp/**: Create files/folders modal
    - **DirtyIndicator/**: Unsaved changes indicator
    - **DownloadProgress/**: Download progress component (uses `useUnicodeAnimation`)
    - **UnicodeAnimation**: Thin wrapper over `useUnicodeAnimation` for rendering braille spinner frames
    - **DropFileMenu/**: Context menu for file drag & drop (move/copy/cancel with replace confirmation)
    - **ExternalLinkApp/**: Reusable external link app component
    - **FilePickerApp/**, **FolderPicker/**: File picker and folder picker modals
    - **GradientPicker/**: Gradient color picker with presets, custom angle, and noise overlay for wallpapers
    - **LanguageFlag/**: SVG flag components for language selection
    - **SettingsSection/**: Reusable settings section wrapper
    - **UnsavedChangesModal/**: Modal dialog for unsaved changes (save/discard/cancel)
    - **CustomAppLoader/**: Dynamic app loader with error and offline states
      - **CustomAppLoader.tsx**: Main loader component
      - **CustomAppLoadingScreen.tsx**: Loading screen
      - **CustomAppNotSupported.tsx**: Not supported message
      - **CustomAppOffline.tsx**: Offline message
  - **WindowDropOverlay**: Drop target overlay for windows (compatible/incompatible visual feedback)
- **Hooks/**: Custom hooks (useOpenApp, useClock, useSystemTheme, useDownload, useApplyFont, useIsDirty, useCloseInterceptor, useNotifications, useFcIcon, useFiIcon, useVscIcon, useDynamicIcon, useContextMenu, useWindowButtonRegistry, useAppUpdate, useLanguageSync, useAppName, useResolvedUrl, useFolderName, useTaskbarHeight, useSearchFilter, useCollapsible, useDragDrop, useFileOperations, useGlobalDropHandler, useDropMenu, usePendingFsDropConsumer, useWindowDropZone, useFdeApi, useJsDos, useDeviceDetection, useAdaptiveDimensions, useTaskbarContextMenu, useFontDownload, useAnimationDuration)
- **Store/**: Zustand stores (desktopStore.ts, settingsStore.ts, closeModalStore.ts, customAppStore.ts)
- **Utils/**: Presentation utilities

### Shared Layer (`packages/core/src/` — interfaces, types, constants, utils)

Code shared across all layers:

- **Interfaces/**: TypeScript contracts (IWindowManager, IFileSystem, AppEntry, etc.)
  - **IComponentProps.ts**: Props interfaces for all presentation components
  - **IWindowContentProps.ts**: Interface for app components (`WindowContentProps`, `MenuBarBuilder`)
  - **WindowEntity.ts**: Window entity type with contentData
  - **ISettingsState.ts**: Settings state interface (wallpaper, font, theme, custom colors)
  - **IAppMenuElement.ts**: Menu bar element types (menu, item, divider, combobox, switch, slider, text-input)
- **Types/**: Utility types
- **Constants/**: Global constants (APPS, Colors, Icons, Animations, Fonts)
- **Utils/**: Utility functions (getFileExtension, sortNodes, getAppIdForMime, buildGradientCSS, createNoiseDataUrl, resolveFileContent, buildBreadcrumbs, buildPath)
- **Testing/**: Test utilities (mocks, helpers: makeWindow, makeWindowEntity, resetDesktopStore, renderWithMantine)

## Window Component Architecture

The `Window` component uses a centralized registry pattern to manage apps:

### WindowContentProps

All app components receive `WindowContentProps` instead of individual props:

```tsx
interface WindowContentProps {
  window?: WindowEntity; // The window entity with metadata and contentData
  notifyReady?: (contentData?: Record<string, unknown>) => void; // Callback to push data back
}
```

### AppRegistration System

Apps are managed through a three-tier registry system:

**1. Core Apps (`packages/core/src/components/Window/helperRegistry.ts` — `initCoreRegistry()`)**

Bundled with the library and loaded asynchronously:

- Files, Settings, PDF Viewer, Image Viewer
- Uploader, Create Item, Notes/Notepad, Calendar
- Menu Editor, Device Info, Terminal, Code Server, Storybook

**2. User Apps (`src/Presentation/Components/Window/AppRegistry.tsx`)**

Application-specific apps defined in the example app:

- Welcome, LinkedIn, GitHub, DosEmulator, DOOM

**3. Custom Apps (Docker runtime)**

Dynamic apps loaded from `/dist-apps/apps-manifest.json` with hot-reload support.

**Architecture:**

```
FdeDesktop.mount()
  └── initCoreRegistry()     // Load core apps asynchronously
      └── registerComponents(customApps)  // Merge user apps
          └── Desktop + Taskbar render with merged registry
```

**Key Files:**

- `packages/core/src/components/Window/helperRegistry.ts`: Core registry — `initCoreRegistry()`, `registerComponents()`, `getAppComponent()`, etc.
- `packages/core/src/components/Window/lazyApps.ts`: Lazy imports for all core app components
- `src/Presentation/Components/Window/AppRegistry.tsx`: Example app's `userApps` definition

**Registration in App:**

```tsx
import { FdeDesktop } from '@fde-desktop/fde-core';
import { userApps } from './AppRegistry';

function App() {
  return <FdeDesktop customApps={userApps}>{/* Desktop content */}</FdeDesktop>;
}
```

All app registration follows a consistent pattern:

```tsx
const userApps: Record<string, AppRegistryEntry> = {
  'image-viewer': {
    component: ImageViewerApp,
    MenuBarComponent: ImageViewerMenuBar, // React component (recommended)
    appName: 'Image Viewer',
  },
  pdf: {
    component: PdfApp,
    MenuBarComponent: PdfMenuBar,
    appName: 'PDF',
  },
  // ...other apps
};
```

**Two patterns for menu bars:**

| Pattern            | Use When                             |
| ------------------ | ------------------------------------ |
| `MenuBarComponent` | Reactive state (sliders, zoom, etc.) |
| `buildMenuBar`     | Static menus only (older apps)       |

For new apps, prefer `MenuBarComponent`. See [how-to-create-an-app.md](how-to-create-app.md) for details.

## State Management with Zustand

The project uses multiple Zustand stores with persist middleware. Desktop state and settings are saved to localStorage, while the file system (nodes and blobs) is stored in IndexedDB. When you close the tab and come back, everything is where you left it.

### desktopStore (`packages/core/src/stores/desktopStore.ts`)

Main store for desktop state:

- **windows**: Array of all open windows with contentData
- **icons**: Desktop icons
- **fsNodes**: File system nodes (virtual file system)
- **clipboard**: Clipboard content (copy/cut operations)
- **filesCurrentFolderId**: Current folder in Files app
- **contextMenu**: Context menu state (position, items, target)
- **notifications**: System notifications
- **pendingFsDrop**: Pending file drop for cross-navigation coordination (nodeId, targetFolderId, position)
- **desktopFolderId**: Root folder ID for desktop icon file operations

### settingsStore (`packages/core/src/stores/settingsStore.ts`)

User preferences and theme settings:

- **wallpaper**: Background image URL or CSS gradient
- **launcherIcon**: Icon for the start menu button
- **font**: Selected font family
- **downloadedFonts**: Array of downloaded Google Fonts
- **theme**: Current theme (light/dark mode with color values)
- **themeSetManually**: Whether user manually set theme (vs system)
- **customThemeColors**: Custom color overrides for taskbar, window, accent
- **language**: Current UI language ('en' | 'es')
- **wallpaperModule**: Active wallpaper module ('default' for static image | 'gradient' for gradient wallpaper | 'webgl' for live shader)
- **gradientConfig**: Gradient wallpaper configuration (type, colors, angle, noise settings)
- **wallpaperShader** / **wallpaperShaderSpeed** / **wallpaperShaderIntensity**: Live WebGL wallpaper preset and animation params (see [[wallpaper-system]])

### closeModalStore (`packages/core/src/stores/closeModalStore.ts`)

Handles close confirmation dialogs:

- **isModalOpen**: Whether a close confirmation modal is displayed
- **setIsModalOpen**: Toggle modal visibility

### customAppStore (`packages/core/src/stores/customAppStore.ts`)

Manages custom (dynamic) apps in Docker mode:

- **customApps**: Array of loaded custom app manifests
- **isLoading**: Loading state for custom apps
- **error**: Error state if loading fails
- **loadCustomApps**: Load custom app manifests from server
- **registerApp**: Register a new custom app
- **unregisterApp**: Remove a custom app

Used by `CustomAppLoader` and `useCustomAppHMR` to manage dynamic apps.

### AppTempMemory (`packages/core/src/stores/AppTempMemory.ts`)

Temporary snapshots for `useIsDirty` hook:

- **snapshots**: Record of appId → snapshot data
- **setSnapshot**: Store a snapshot for an app
- **getSnapshot**: Retrieve a snapshot for an app
- **clearSnapshot**: Remove a snapshot

All stores persist to localStorage automatically.

## What's Saved and Where

### IndexedDB

| Database            | Store   | What it saves                                        |
| ------------------- | ------- | ---------------------------------------------------- |
| `fde-desktop-fs`    | `nodes` | File system nodes (files and folders metadata)       |
| `fde-desktop-fs`    | `blobs` | File blobs with SHA-256 hash deduplication           |
| `fde-desktop-blobs` | `blobs` | Standalone blob store (used by `IndexedDBBlobStore`) |

### localStorage

| Key                         | What it saves                           |
| --------------------------- | --------------------------------------- |
| `fde-desktop`               | Desktop state (windows, icons)          |
| `fde-desktop:settings`      | User settings (theme, wallpaper, font)  |
| `fde-desktop:appTempMemory` | Temporary snapshots for useIsDirty hook |
| `fde-desktop:version`       | App version (for detecting updates)     |

## Docker Architecture

fde-desktop supports running inside Docker containers with full filesystem access and runtime detection.

### Unified Architecture

Both development and production use the **same architecture** with nginx + supervisord + gosu:

```
┌─────────────────────────────────────────────────────────────────┐
│              Unified Architecture (Dev & Prod)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Entry: root → fix volumes → gosu bun → supervisord            │
│                                                                 │
│  supervisord                                                    │
│  ├── nginx (port 8080) - proxies /api/* to localhost:3001      │
│  ├── api (port 3001) - REST API + WebSocket                     │
│  ├── watcher - Rebuilds apps when ./apps/* changes              │
│  └── [vite] - Dev only: HMR for React code                     │
│                                                                 │
│  Dev:  Source code bind mounted, api runs from src/             │
│  Prod: Bundled server (dist-server/), static files in image     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Runtime Detection

The framework automatically detects the runtime environment:

```typescript
// src/Shared/Utils/getRuntime.ts
export function getRuntime(): 'browser' | 'docker' | 'tauri' {
  if (typeof window === 'undefined') return 'browser';
  if ((window as any).__FDE_IN_DOCKER__ === true) return 'docker';
  if ((window as any).__TAURI__) return 'tauri';
  return 'browser';
}
```

### FileSystem Adapter Pattern

The filesystem uses the Adapter pattern from the Ports & Adapters architecture:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Domain Layer                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  IFileSystem (Port/Interface)                              │ │
│  │  - getNode(id): FSNode                                     │ │
│  │  - createFile(name, content, parentId): FileNode          │ │
│  │  - createFolder(name, parentId): FolderNode               │ │
│  │  - delete(id): void                                        │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ▲                                      │
│                           │ depends on                           │
└───────────────────────────┼─────────────────────────────────────┘
                            │
┌───────────────────────────┼─────────────────────────────────────┐
│                    Infrastructure Layer                          │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │ IndexedDBFS     │  │ DockerFS        │  │ TauriFS     │  │
│  │ (Browser)       │  │ (Container)      │  │ (Desktop)      │  │
│  │                 │  │                  │  │                │  │
│  │ - IndexedDB API │  │ - fetch('/api') │  │ - Node fs      │  │
│  │ - Blob storage  │  │ - REST endpoints │  │ - tauri     │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

For detailed documentation, see the related wiki pages listed in the sources.