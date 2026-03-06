# Architecture

This project is a virtual desktop in the browser, like those web-based desktop environments you might find on certain web services. The idea is simple: recreate the feeling of a real operating system inside Chrome or Firefox.

## The Tech Stack

Before diving into the details, here's what it's built with:

| Technology        | Why                                                                  |
| ----------------- | -------------------------------------------------------------------- |
| **React 18**      | What I know and works well                                           |
| **TypeScript**    | Window state is complex, types catch bugs before they hit production |
| **react-rnd**     | 170k weekly downloads. Handles all the drag and resize math          |
| **Zustand**       | State management without the boilerplate. We're happy with it        |
| **Mantine**       | Pretty Components Without a Designer                                 |
| **Framer Motion** | Animations that don't kill performance                               |

## Hexagonal Architecture (Ports & Adapters)

The project uses a simplified hexagonal architecture, balancing clean separation with practical simplicity:

```
Domain (pure entities/factories)
   ↓
Infrastructure (adapters: react-rnd, localStorage)
   ↓
Presentation (React components + Zustand stores)
```

### Domain Layer (`src/Domain/`)

Pure business entities live here. No external dependencies, no React, nothing. Just plain TypeScript factories:

- **Window.ts**: Factory for creating window entities
- **FileSystem.ts**: Factories for file system nodes (files and folders)
- **DesktopIcon.ts**: Factory for desktop icons

### Application Layer (`src/Application/`)

Contains the interface contracts (ports) that adapters implement:

- **IWindowManager**: Interface for window operations
- **IFileSystem**: Interface for file system operations
- **IThemeProvider**: Interface for theme management

The use cases were intentionally removed as they added unnecessary indirection. The stores call adapters directly, keeping the architecture simple and practical.

### Infrastructure Layer (`src/Infrastructure/`)

The adapters that connect the real world with our logic:

- **WindowManagerAdapter.ts**: Implements `IWindowManager`. Manages the entire window lifecycle (open, close, minimize, maximize, focus, move, resize). Also handles the z-index strategy with alwaysOnTop.
- **LocalStorageFileSystem.ts**: Implements `IFileSystem`. Persists the file system to browser localStorage. Supports seeding from a manifest.
- **DefaultThemeProvider.ts**: Implements `IThemeProvider`. Manages light/dark themes.
- **MantineThemeAdapter.ts**: Converts our custom Theme object to the format Mantine expects.
- **i18n.ts**: Internationalization configuration using react-i18next. Supports English and Spanish with automatic language detection.

### Presentation Layer (`src/Presentation/`)

This is where all the React stuff lives:

- **Components/**: UI components (Window, Taskbar, DesktopIcon, Apps, etc.)
  - **Taskbar/**: The bottom bar showing open windows and system controls
  - **TaskbarContextMenu/**: Right-click menu for taskbar items (window controls: minimize, maximize, restore, exit)
  - **Launcher/**: Start menu / app launcher with settings sections
  - **Window/**: Draggable, resizable window component using react-rnd
    - **AppRegistry.tsx**: Central registry that maps app IDs to components and menu bar builders
    - **AppReadyContext.tsx**: React context for app-window communication
    - **useAppReady.ts**: Hook to access notifyReady and getContentData from context
  - **DesktopIcon/**: Icons on the desktop that open apps
  - **Apps/**: Built-in applications (Files, Terminal, Settings, Notes/Notepad, PDF Viewer, Image Viewer, Calendar, Storybook)
  - **Shared/**: Reusable components (AppIcon, FilePickerApp, CreateItemApp, etc.)
- **Hooks/**: Custom hooks (useOpenApp, useClock, useSystemTheme, useDownload, useApplyFont, useIsDirty, useCloseInterceptor, useNotifications, useFcIcon, useBiIcon, useContextMenu, useWindowButtonRegistry, useAppVersion, useI18n)
- **Store/**: Zustand stores (desktopStore.ts, settingsStore.ts, closeModalStore.ts)

### Shared Layer (`src/Shared/`)

Code shared across all layers:

- **Interfaces/**: TypeScript contracts (IWindowManager, IFileSystem, AppEntry, etc.)
  - **IComponentProps.ts**: Props interfaces for all presentation components
  - **IWindowContentProps.ts**: Interface for app components (`WindowContentProps`, `MenuBarBuilder`)
  - **WindowEntity.ts**: Window entity type with contentData
  - **ISettingsState.ts**: Settings state interface (wallpaper, font, theme, custom colors)
  - **IAppMenuElement.ts**: Menu bar element types (menu, item, divider, combobox, switch, slider, text-input)
- **Types/**: Utility types
- **Constants/**: Global constants (APPS, Colors, Icons, Animations, Fonts)
- **Utils/**: Utility functions (getFileExtension, sortNodes, getAppIdForMime)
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

### AppRegistry

All app registration lives in one place (`Window/AppRegistry.tsx`):

```tsx
const registry: Record<string, AppRegistryEntry> = {
  'image-viewer': {
    component: ImageViewerApp,
    buildMenuBar: buildImageViewerMenuBarFn,
  },
  // ...other apps
};
```

### notifyReady Pattern

Apps use `notifyReady` to communicate with the window/menu bar:

```tsx
const ImageViewerApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    notifyReady?.({
      ...(win?.contentData ?? {}),
      setPickerOpen: () => setPickerOpen(true),
    });
  }, [win, notifyReady]);

  return <div>...</div>;
};
```

The menu bar builder reads these values from `window.contentData`:

```tsx
const buildImageViewerMenuBarFn: MenuBarBuilder = (window: WindowEntity) => {
  const setPickerOpen = window.contentData?.setPickerOpen as (() => void) | undefined;
  return buildImageViewerMenuBar(
    () => setPickerOpen?.(),
    () => closeWindow(window.id),
  );
};
```

This decoupling means:

- **Components** don't know about windows or menu bars
- **Menu bars** are recomputed every render with fresh contentData
- **All registration** is centralized in one file

## Typical Data Flow

1. User **double clicks** on a desktop icon
2. The `DesktopIcon` component calls `useOpenApp()` with the app ID
3. `useOpenApp` looks up the app in the `APPS` registry (in `src/Shared/Constants/apps.ts`)
4. Generates a random position for the window
5. Calls `openWindow()` on the store (`desktopStore.ts`)
6. The store delegates to `WindowManagerAdapter` (in Application layer)
7. `WindowManagerAdapter` creates the `Window` entity with its unique z-index
8. Adds it to the windows array in the store
9. The `Window` component:
   - Looks up the app component in `AppRegistry`
   - Creates `AppReadyProvider` context
   - Renders the app with `WindowContentProps`
   - Computes the menu bar from the builder (if present)

## State Management with Zustand

The project uses multiple Zustand stores with persist middleware. Everything is saved to localStorage so when you close the tab and come back, everything is where you left it.

### desktopStore (`src/Presentation/Store/desktopStore.ts`)

Main store for desktop state:

- **windows**: Array of all open windows with contentData
- **icons**: Desktop icons
- **fsNodes**: File system nodes (virtual file system)
- **clipboard**: Clipboard content (copy/cut operations)
- **filesCurrentFolderId**: Current folder in Files app
- **contextMenu**: Context menu state (position, items, target)
- **notifications**: System notifications

### settingsStore (`src/Presentation/Store/settingsStore.ts`)

User preferences and theme settings:

- **wallpaper**: Background image URL
- **launcherIcon**: Icon for the start menu button
- **font**: Selected font family
- **downloadedFonts**: Array of downloaded Google Fonts
- **theme**: Current theme (light/dark mode with color values)
- **themeSetManually**: Whether user manually set theme (vs system)
- **customThemeColors**: Custom color overrides for taskbar, window, accent
- **language**: Current UI language ('en' | 'es')

### closeModalStore (`src/Presentation/Store/closeModalStore.ts`)

Handles close confirmation dialogs:

- **isModalOpen**: Whether a close confirmation modal is displayed
- **setIsModalOpen**: Toggle modal visibility

### AppTempMemory (`src/Presentation/Store/AppTempMemory.ts`)

Temporary snapshots for `useIsDirty` hook:

- **snapshots**: Record of appId → snapshot data
- **setSnapshot**: Store a snapshot for an app
- **getSnapshot**: Retrieve a snapshot for an app
- **clearSnapshot**: Remove a snapshot

All stores persist to localStorage automatically.

## What's Saved to localStorage

| Key                          | What it saves                               |
| ---------------------------- | ------------------------------------------- |
| `fran-desktop`               | Complete desktop state (windows, icons, fs) |
| `fran-desktop:filesystem`    | Virtual file system (separate store)        |
| `fran-desktop:settings`      | User settings (theme, wallpaper, font)      |
| `fran-desktop:appTempMemory` | Temporary snapshots for useIsDirty hook     |
| `fran-desktop:version`       | App version (for detecting updates)         |

Everything stays on your machine. No cookies, no servers, no tracking. Total privacy.

## Internationalization (i18n)

The project uses react-i18next for internationalization:

- **Infrastructure/i18n.ts**: i18n configuration with automatic language detection
- **Shared/Locales/**: Translation files organized by language (`en/`, `es/`)
- **useI18n hook**: Custom hook for translations and language switching

Supported languages:

- English (en) - default fallback
- Spanish (es)

Language detection and persistence:

1. First visit: Detects browser language via `i18next-browser-languagedetector`
2. If detected language is not supported, falls back to English
3. User preference saved to localStorage via settingsStore
4. Manual switch available via Settings app or Taskbar language selector

Translation namespaces:

- `common`: Common UI strings (buttons, labels, themes)
- `apps`: App names and descriptions
- `settings`: Settings sections and options
- `window`: Window-related strings
- `contextMenu`: Context menu strings
- `notifications`: Notification strings

## Window Z-Index Strategy

Normal windows have sequential z-index: 1, 2, 3...
"Always on top" windows have an offset of +10000: 10001, 10002...

This guarantees they're always above normal ones, no matter how many normal windows are open.

## Next Step

Now that you know how the architecture works, check out [folder-structure.md](./folder-structure.md) to see how the code is organized on disk.

## Recent Changes

### New Stores (2024-2025)

Split global state into multiple focused stores:

- **settingsStore**: Separated user preferences (wallpaper, font, theme, custom colors) from desktop state
- **closeModalStore**: Dedicated store for close confirmation dialogs

### Enhanced Menu Bar System

All apps with menus now use the centralized `AppRegistry` pattern:

- **NotesApp**: Full-featured markdown editor with New, Save, Save As, Exit menu
- **ImageViewerApp**: Simple File > Open/Exit menu
- **PdfApp**: File > Open/Exit menu
- **SettingsApp**: Edit > Discard changes, File > Exit menu

### Window Content Data Pattern

成熟 production-ready pattern for app-window communication:

```tsx
// App pushes data via notifyReady
notifyReady?.({
  actions: { new: handleNew, save: handleSave },
  isDirty,
  setPickerOpen: () => setPickerOpen(true),
});

// Menu bar reads from window.contentData
const actions = window.contentData?.actions as { save: () => void } | undefined;
```

### TaskbarContextMenu Enhancements

Right-click menu on taskbar buttons now includes:

- **Minimize**: Minimize window to taskbar
- **Maximize**: Maximize window to full screen
- **Restore**: Restore minimized/maximized window
- **Close**: Close the window
- Window state-aware options (only shows applicable actions)

### Font System

New font management system with Google Fonts integration:

- User can select from multiple font families
- Automatic Google Fonts loading and persistence
- `useApplyFont` hook applies font globally
- Downloaded fonts persist across sessions

### Download Hook

Added `useDownload` hook for streaming HTTP downloads:

- Real-time progress tracking (bytes loaded, percent complete)
- Handles Content-Length headers
- Fallback for environments without ReadableStream
- Used by version update system

### Built-in Apps

Current app lineup:

- **Calendar**: Calendar view
- **Files**: File explorer with folder tree and file list
- **Github**: GitHub profile link
- **Image Viewer**: Image viewer with file picker
- **LinkedIn**: LinkedIn profile link
- **Notes**: Markdown editor with rich text toolbar
- **PDF Viewer**: PDF document viewer
- **Settings**: Appearance, launcher, font, and reset settings
- **Storybook**: Storybook playground
- **Terminal**: Placeholder (coming soon)
