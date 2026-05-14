---
title: Settings App
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [settings-app, core-app]
sources: []
---

# Settings App

System configuration with dirty tracking and single-window mode.

## Features

- Theme selection (dark/light)
- Wallpaper selection
- Language settings
- Font size adjustment
- Sound toggles
- Export/Import settings

## Single Window

Only one settings window allowed. Attempting to open again focuses existing window.

## Menu Bar

```typescript
// Save button (only when dirty)
<MenuBarButton onClick={save}>Save</MenuBarButton>
```

## Related

- [[settings-store]] — Settings state
- [[app-menu-bar]] — Menu bar
