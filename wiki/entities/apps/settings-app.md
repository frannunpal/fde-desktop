---
title: Settings App
created: 2025-01-23
updated: 2025-01-23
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

## contentData routing

SettingsApp reads `window.contentData.initialSection` to open directly in a specific section:

| contentData | Behavior |
|-------------|----------|
| `{ initialSection: 'wallpaper' }` | Opens directly in Wallpaper settings |
| `{ initialSection: 'skins' }` | Opens directly in Skins settings |
| `{ initialSection: 'appearance' }` | Opens directly in Appearance settings |
| `undefined` or unknown | Shows the overview grid with all section cards |

This is used by the desktop context menu ("Settings → Wallpaper") and can be
used by any caller that opens Settings via `openApp`.

## Menu Bar

```typescript
// Save button (only when dirty)
<MenuBarButton onClick={save}>Save</MenuBarButton>
```

## Related

- [[settings-store]] — Settings state
- [[app-menu-bar]] — Menu bar
