---
title: Desktop Store
created: 2025-01-23
updated: 2026-09-13
type: entity
tags: [desktop-store, zustand, store]
sources: [packages/core/src/stores/desktopStore.ts]
---

# Desktop Store

Main state store for desktop environment.

## State

```typescript
interface DesktopState {
  // Windows
  windows: WindowEntity[];
  focusedWindowId: string | null;
  viewportWidth: number;
  viewportHeight: number;

  // Snapping (transient — never persisted)
  snappedWindows: Record<string, SnappedWindow>; // { zone, previous }

  // Icons
  desktopIcons: DesktopIconEntity[];
  selectedIcons: string[];

  // Clipboard
  clipboard: ClipboardContent | null;

  // Launcher
  launcherFolders: LauncherFolder[];
  customApps: CustomAppManifest[];

  // Filesystem
  rootHandle: FileSystemHandle | null;

  // Notifications
  notifications: TrayNotification[];
}
```

## Actions

| Action | Description |
|--------|-------------|
| `openWindow` | Create new window |
| `closeWindow` | Remove window |
| `focusWindow` | Bring to front |
| `minimizeWindow` | Hide to taskbar |
| `maximizeWindow` | Full screen |
| `snapWindow` | Snap to a `SnapZone` and remember the previous geometry |
| `restoreSnappedWindow` | Return a snapped/maximized window to its previous geometry |
| `addDesktopIcon` | Add icon |
| `removeDesktopIcon` | Remove icon |
| `moveDesktopIcon` | Move icon |
| `addNotification` | Push a notification (consumed by [[notification-center]]) |
| `removeNotification` | Dismiss a notification by id |

## Snapping

`snapWindow(id, zone)` resolves the tile geometry through `getSnapGeometry`
(domain module `domain/windowSnapping.ts`), calls
`windowManager.applyGeometry` and persists the resulting `x/y/width/height`
plus `state` (`'maximized'` for the top edge, `'normal'` otherwise) on the
window. It also records the **first** pre-snap geometry in `snappedWindows` —
re-snapping a window to another zone keeps the original size, so
`restoreSnappedWindow` always comes back to where the window started.

`snappedWindows` is transient: it is never persisted, and closing a window
removes its entry. See [[window-snapping]] and [[window-manager-adapter]].

## Notifications

Notifications live in this store and are rendered exclusively by
[[notification-center]] in the [[taskbar]]. `addNotification` accepts a
`NotificationItem` and stamps `receivedAt` as the item enters the store, so the
tray reads the arrival time instead of calling `Date.now()` while rendering.
Read/mark-all state belongs to that component and is intentionally not stored here.

## Filesystem lifecycle

`initFs(userId?)` initializes the [[docker-filesystem]] / [[indexeddb-filesystem]]
singleton and then populates `fsNodes`, `desktopFolderId` and the desktop icons.

It is **keyed on the active user**: the adapter is only re-initialized when the
requested `userId` differs from the one it is already initialized for (module-level
`fsInitializedForUser`, cleared by `resetDesktopState()`). Re-initializing hands out a
fresh id for every node, so ids already held by the UI (desktop icons, `fsNodes`,
clipboard) would become unresolvable and their operations would silently do nothing.
Callers must therefore not treat `initFs` as a refresh: the [[FdeDesktopContent]]
effect depends on the user id, never on `openApp` (whose identity changes with the
custom-app list).

## Related

- [[window]] — Window entity
- [[desktop]] — Desktop component
- [[notification-center]] — Notification tray
- [[window-snapping]] — Snap zones and geometry
