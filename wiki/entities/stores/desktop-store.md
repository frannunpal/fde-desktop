---
title: Desktop Store
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [desktop-store, zustand, store]
sources: []
---

# Desktop Store

Main state store for desktop environment.

## State

```typescript
interface DesktopState {
  // Windows
  windows: WindowEntity[];
  focusedWindowId: string | null;
  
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
  notifications: Notification[];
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
| `addDesktopIcon` | Add icon |
| `removeDesktopIcon` | Remove icon |
| `moveDesktopIcon` | Move icon |

## Related

- [[window]] — Window entity
- [[desktop]] — Desktop component
