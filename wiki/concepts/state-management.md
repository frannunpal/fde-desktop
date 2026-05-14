---
title: State Management
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [zustand, state, architecture]
sources: []
---

# State Management

FDE Desktop uses Zustand for state management with a snapshot pattern for dirty state tracking.

## Stores

### desktopStore
Main state for desktop:
- `windows` — Open windows array
- `icons` — Desktop icons
- `clipboard` — Clipboard content
- `launcherFolders` — Launcher configuration

### settingsStore
User preferences:
- `theme` — Dark/light mode
- `wallpaper` — Background image
- `language` — i18n language
- `sounds` — Sound effects

### customAppStore
Dynamic app state:
- `registeredApps` — Registered custom apps
- `manifests` — App manifests

## Snapshot Pattern

For tracking unsaved changes:

```typescript
const { snapshot, restore } = useTempMemoryStore();
const isDirty = !isEqual(currentState, snapshot);
```

## Related

- [[desktop-store]] — Main store
- [[settings-store]] — Settings store
- [[temp-memory-store]] — Snapshot store
