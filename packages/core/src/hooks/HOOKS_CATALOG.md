# Hooks Catalog

Complete catalog of hooks in `packages/core/src/hooks/`.

---

## App Management

### `useOpenApp`
**Purpose:** Opens an application window with configurable position and size.

**Parameters:**
- Returns a function that accepts:
  - `appId: string` - Application identifier
  - `options?: OpenHookOptions`
    - `contentData?: Record<string, unknown>` - Data passed to app content
    - `position?: { x: number; y: number }` - Window position
    - `size?: { width: number; height: number }` - Window dimensions

**Returns:** `void`

**Usage:**
```tsx
const openApp = useOpenApp();
openApp('files', { position: { x: 100, y: 100 } });
```

---

### `useAppName`
**Purpose:** Resolves translated application name from appId.

**Parameters:**
- `appId: string | undefined`

**Returns:** `string` - Translated app name or empty string

**Usage:**
```tsx
const name = useAppName('files'); // Returns translated name
```

---

### `useFdeApi`
**Purpose:** Returns the FDE Desktop API instance for native integration.

**Parameters:** None

**Returns:** `FdeDesktopAPI | null`

**Usage:**
```tsx
const api = useFdeApi();
if (api) {
  await api.someMethod();
}
```

---

### `useCustomAppHMR`
**Purpose:** Hot Module Replacement for custom apps in development/Docker environment.

**Parameters:**
- `callbacks: HMRCallbacks`
  - `onReload: (appId: string) => void`
  - `onRegistered?: (manifest: CustomAppManifest) => void`
  - `onUnregistered?: (appId: string) => void`

**Returns:** `void`

**Usage:**
```tsx
useCustomAppHMR({
  onReload: (appId) => reloadApp(appId),
  onRegistered: (manifest) => showNotification(manifest.name),
});
```

---

### `useCustomAppLifecycle`
**Purpose:** Simplified hook for custom app lifecycle management (combines HMR with notifications).

**Parameters:** None

**Returns:** `void`

---

### `useAppUpdate`
**Purpose:** Checks for application updates on startup. Works differently in Electron vs web.

**Parameters:** None

**Returns:** `void`

---

## Window Management

### `useCloseInterceptor`
**Purpose:** Intercepts window close events for dirty state handling (unsaved changes prompt).

**Parameters:**
- `options: UseCloseInterceptorOptions`
  - `isDirtyGetter: () => boolean` - Function returning dirty state
  - `windowId?: string` - Target window ID
  - `onDiscard?: () => void` - Called when user discards changes
  - `onSave?: () => void` - Called when user saves changes

**Returns:** `void`

**Usage:**
```tsx
useCloseInterceptor({
  isDirtyGetter: () => hasUnsavedChanges,
  onDiscard: () => resetForm(),
  onSave: () => saveChanges(),
});
```

---

### `useWindowButtonRegistry`
**Purpose:** Context for tracking window button positions (for minimize animation targets).

**Parameters:** None (must be used within `WindowButtonRegistryProvider`)

**Returns:**
- `register: (id: string, rect: DOMRect) => void`
- `unregister: (id: string) => void`
- `getRect: (id: string) => DOMRect | undefined`

---

## File System Operations

### `useFileOperations`
**Purpose:** File system operations: move, copy with conflict resolution and notifications.

**Parameters:** None

**Returns:**
- `moveNode: (nodeId: string, targetFolderId: string | null) => Promise<boolean>`
- `copyNode: (nodeId: string, targetFolderId: string | null) => Promise<boolean>`
- `findExistingNode: (name: string, parentFolderId: string | null) => FSNode | undefined`
- `replaceConfirm: { opened: boolean; pending: ... }`
- `showReplaceConfirm: (node, action, targetFolderId) => void`
- `hideReplaceConfirm: () => void`
- `handleReplaceConfirm: (replace: boolean) => Promise<boolean>`

**Usage:**
```tsx
const { moveNode, copyNode } = useFileOperations();
await moveNode(fileId, targetFolderId);
```

---

### `useFolderName`
**Purpose:** Gets translated folder name for predefined launcher folders.

**Parameters:**
- `folder: { id: string; name: string; isPredefined: boolean }`

**Returns:** `string` - Translated name or original name

---

### `useResolvedUrl`
**Purpose:** Resolves IndexedDB URLs (`idb://`) and API URLs to blob URLs for display.

**Parameters:**
- `url: string | undefined`

**Returns:** `string | undefined` - Resolved blob URL or original URL

---

## Drag & Drop

### `useDraggableItem`
**Purpose:** Makes an element draggable using dnd-kit.

**Parameters:**
- `options: UseDraggableItemOptions`
  - `item: DragItemData` - Drag data
  - `disabled?: boolean`

**Returns:**
- `attributes: React.HTMLAttributes<HTMLElement>`
- `listeners: Record<string, unknown> | undefined`
- `setNodeRef: (node: HTMLElement | null) => void`
- `isDragging: boolean`
- `transform: { x: number; y: number } | null`
- `style: React.CSSProperties`

**Usage:**
```tsx
const { attributes, listeners, setNodeRef, style } = useDraggableItem({ item });
<div ref={setNodeRef} {...attributes} {...listeners} style={style}>...</div>
```

---

### `useDroppableArea`
**Purpose:** Makes an element a drop target.

**Parameters:**
- `options: UseDroppableAreaOptions`
  - `target: DropTarget` - Drop target config
  - `disabled?: boolean`

**Returns:**
- `setNodeRef: (node: HTMLElement | null) => void`
- `isOver: boolean`
- `active: DragItemData | null`

---

### `useWindowDropZone`
**Purpose:** Specialized drop zone for windows with MIME type compatibility checking.

**Parameters:**
- `options: UseWindowDropZoneOptions`
  - `windowId: string`
  - `appId: string`
  - `currentFolderId?: string | null`

**Returns:**
- `setNodeRef: (node: HTMLElement | null) => void`
- `isOver: boolean`
- `isDragging: boolean`
- `isCompatible: boolean`
- `isIncompatible: boolean`

---

### `useGlobalDropHandler`
**Purpose:** Handles global drop actions: open files in apps, move/copy operations.

**Parameters:**
- `options: UseGlobalDropHandlerOptions`
  - `showDesktopDropMenu: (params: DropMenuState) => void`

**Returns:** Function `(item: DragItemData, target: DropTarget, position) => void`

---

### `useDragDropState`
**Purpose:** Context for tracking current drag state across components.

**Returns:** `{ activeItem: DragItemData | null }`

---

### `useDropMenu`
**Purpose:** Manages the drop menu UI (copy/move choice menu).

**Parameters:**
- `options?: UseDropMenuOptions`
  - `desktopMode?: boolean`

**Returns:**
- `showDropMenu: (params: DropMenuState) => void`
- `hideDropMenu: () => void`
- `DropMenuElement: ReactNode`

---

### `usePendingFsDropConsumer`
**Purpose:** Consumes pending file system drop operations (for cross-window drops).

**Parameters:**
- `currentFolderId: string | null`
- `onDropMenuOpen: (params: DropMenuState) => void`

**Returns:** `void`

---

## UI & State Management

### `useNotifications`
**Purpose:** Display and manage system notifications with sound support.

**Parameters:** None

**Returns:**
- `notifications: NotificationItem[]`
- `notify: (title: string, message: string, options?) => string` - Returns notification ID
- `dismiss: (id: string) => void`
- `addNotification: (item: NotificationItem) => void`
- `removeNotification: (id: string) => void`

**Usage:**
```tsx
const { notify, dismiss } = useNotifications();
const id = notify('Title', 'Message', { fcIcon: 'FcApproval' });
```

---

### `useSystemTheme`
**Purpose:** Synchronizes app theme with system preference (dark/light).

**Parameters:** None

**Returns:** `void`

---

### `useClock`
**Purpose:** Returns current time string, updates every second.

**Parameters:** None

**Returns:** `string` - Formatted time (e.g., "10:30 PM")

---

### `useAdaptiveDimensions`
**Purpose:** Returns responsive window dimensions based on viewport size.

**Parameters:** None

**Returns:**
- `defaultWidth: number`
- `defaultHeight: number`
- `minWidth: number`
- `minHeight: number`

---

### `useCollapsible`
**Purpose:** Manages expand/collapse state for accordion-like UIs.

**Parameters:**
- `initialExpanded?: Set<string>`

**Returns:**
- `expanded: Set<string>`
- `toggle: (id: string) => void`
- `expand: (id: string) => void`
- `collapse: (id: string) => void`
- `expandAll: (ids: string[]) => void`
- `collapseAll: () => void`
- `reset: () => void`
- `isExpanded: (id: string) => boolean`

---

### `useTaskbarHeight`
**Purpose:** Measures taskbar menu height for positioning.

**Parameters:**
- `opened: boolean`

**Returns:**
- `menuRef: RefObject<HTMLDivElement>`
- `menuHeight: number`

---

### `useContextMenu`
**Purpose:** Manages context menu state (position, open/close).

**Parameters:**
- `offsetY?: number` - Y offset for menu positioning
- `appId?: string` - Optional app ID for conditional context menu

**Returns:**
- `opened: boolean`
- `position: MenuPosition`
- `open: (e: MouseEvent, customOffsetY?: number) => void`
- `close: () => void`

---

### `useTaskbarContextMenu`
**Purpose:** Specialized context menu for taskbar items.

**Parameters:** None

**Returns:**
- `activeMenu: TaskbarMenuType` - 'window' | 'panel' | 'launcher' | null
- `position: MenuPosition`
- `targetWindowId: string | null`
- `windowMenuOpened: boolean`
- `panelMenuOpened: boolean`
- `launcherMenuOpened: boolean`
- `openWindowMenu: (e: React.MouseEvent, windowId: string) => void`
- `openPanelMenu: (e: React.MouseEvent) => void`
- `openLauncherMenu: (e: React.MouseEvent) => void`
- `closeMenu: () => void`

---

### `useMenuBarUtils` (appendDirtyIndicator)
**Purpose:** Appends dirty indicator to menu items when there are unsaved changes.

**Parameters:**
- `items: AppMenuElement[]`
- `isDirty: boolean`

**Returns:** `AppMenuElement[]`

---

## Device & Responsive

### `useDeviceDetection`
**Purpose:** Detects device type and orientation for responsive behavior.

**Parameters:** None

**Returns:**
- `isMobile: boolean`
- `isTablet: boolean`
- `isDesktop: boolean`
- `isPortrait: boolean`
- `shouldShowWarning: boolean`
- `screenWidth: number`
- `screenHeight: number`

---

## Icons & Animation

### `useDynamicIcon` / `useFiIcon` / `useFcIcon` / `useVscIcon`
**Purpose:** Dynamically loads icons from react-icons library.

**Parameters:**
- `name: string` - Icon name
- `library: IconLibrary` - 'fi' | 'fc' | 'vsc'

**Returns:** `IconType | null`

**Usage:**
```tsx
const Icon = useFcIcon('FcApproval');
{Icon && <Icon />}
```

---

### `useDynamicIconElement` / `useFiIconElement` / `useFcIconElement` / `useVscIconElement`
**Purpose:** Returns React element directly for icon.

**Parameters:**
- `name: string`
- `library: IconLibrary`
- `props?: IconBaseProps`

**Returns:** `ReactElement | null`

---

### `useUnicodeAnimation` / `useUnicodeAnimationElement`
**Purpose:** Braille spinner animations for loading states.

**Parameters:**
- `name: BrailleSpinnerName` - e.g., 'brailleSpin', 'dotsByb'

**Returns:** `string` (current frame) or `ReactElement`

---

### `useAnimationDuration`
**Purpose:** Returns animation variants scaled to user's animation duration setting.

**Parameters:** None

**Returns:**
- `duration: number`
- `windowVariants: AnimationVariants`
- `panelVariants: AnimationVariants`
- `minimizeVariant: ...`
- `restoreVariant: ...`
- `maximizeTransition: ...`
- `easeIn: ...`
- `easeOut: ...`

---

## Download & Data

### `useDownload`
**Purpose:** File download with progress tracking.

**Parameters:** None

**Returns:**
- `status: DownloadStatus` - 'idle' | 'downloading' | 'done' | 'error'
- `loaded: number`
- `total: number | null`
- `percent: number | null`
- `error: string | null`
- `download: (url: string) => Promise<string | null>`
- `reset: () => void`

**Usage:**
```tsx
const { download, status, percent } = useDownload();
await download('https://example.com/file.txt');
```

---

### `useFontDownload`
**Purpose:** Downloads and injects Google Fonts fonts.

**Parameters:**
- `font: string | null`

**Returns:**
- `progress: FontDownloadProgress`
- `isDownloaded: boolean`
- `reset: () => void`
- Plus React Query properties (`isFetching`, `isError`, etc.)

---

### `useSearchFilter`
**Purpose:** Filters items by search query.

**Parameters:**
- `items: T[]`
- `searchQuery: string`
- `getSearchableText: (item: T) => string | string[]`

**Returns:** `T[]` - Filtered items

**Usage:**
```tsx
const filtered = useSearchFilter(items, query, item => item.name);
```

---

### `useIsDirty`
**Purpose:** Tracks unsaved changes state with persistence and snapshot management.

**Parameters:**
- `options: UseIsDirtyOptions<T>`
  - `snapshotRef: React.MutableRefObject<T | null>`
  - `getCurrentState: () => T`
  - `initialSnapshot?: T`
  - `onChange?: (isDirty: boolean) => void`
  - `appId?: string`

**Returns:**
- `isDirty: boolean`
- `takeSnapshot: () => void`
- `reset: () => void`

---

## Sound

### `useSound`
**Purpose:** Play notification sounds with preloading support.

**Parameters:** None

**Returns:**
- `play: (soundIdOrUrl: string, volume?: number) => void`
- `stop: () => void`
- `isPlaying: () => boolean`
- `getBuiltInSoundIds: () => string[]`
- `getSoundDisplayName: (soundId: string) => string`
- `preload: (soundIdOrUrl: string) => Promise<void>`
- `isLoaded: (soundIdOrUrl: string) => boolean`

**Built-in sounds:** `hit`, `drip`, `wistle`, `wood`

---

### `useSoundPreload`
**Purpose:** Preloads sounds at app initialization.

**Parameters:** None

**Returns:** `void`

---

## Localization

### `useLanguageSync`
**Purpose:** Syncs i18n language with settings store and localStorage.

**Parameters:** None

**Returns:** `void`

---

## Fonts & Styling

### `useApplyFont`
**Purpose:** Applies user's selected font and injects font links.

**Parameters:** None

**Returns:** `void`

---

## Providers

### `DragDropProvider` (from useDragDrop)
**Purpose:** Context provider for drag-drop state. Wrap app root.

---

### `WindowButtonRegistryProvider` (from useWindowButtonRegistry)
**Purpose:** Context provider for window button registry. Wrap taskbar.

---

## Utility Functions (Not Hooks)

### `injectFontLink`
**Purpose:** Injects a Google Fonts `<link>` tag into document head.

**Parameters:**
- `font: string`

---

### `registerCloseInterceptor` / `unregisterCloseInterceptor` / `getCloseInterceptor`
**Purpose:** Global registry functions for close interceptors (imperative usage).

---

### `resetHMRState` / `checkHMREndpointExists`
**Purpose:** HMR utility functions for testing and initialization.