---
title: Desktop
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [desktop, component, fde-desktop]
sources: []
---

# Desktop

![Desktop Structure](../assets/desktop-structure.svg)


Component that represents the main desktop area. Contains the wallpaper, desktop icons, and serves as the container for all windows.

## Purpose

The Desktop component provides:
- Wallpaper background
- Desktop icon container
- Drop zone for files
- Window container layer

## Props

No props — receives configuration from stores.

## Structure

```
Desktop
├── Wallpaper (background image)
├── DesktopIcon[] (draggable icons)
├── Window[] (application windows)
└── Taskbar (fixed at bottom)
```

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useDesktopStore` | Icons, windows state |
| `useSettingsStore` | Wallpaper, theme |
| `useDragDrop` | File drop handling |

## Related

- [[fde-desktop]] — Root component
- [[desktop-icon]] — Desktop icons
- [[window]] — Window entity
- [[taskbar]] — Taskbar component
