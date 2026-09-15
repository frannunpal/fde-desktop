---
title: Desktop
created: 2025-01-23
updated: 2026-09-10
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
├── Wallpaper (static image | gradient CSS | live WebGL canvas)
├── DesktopIcon[] (draggable icons)
├── Window[] (application windows)
├── Snap preview (portal, while dragging a window)
└── Taskbar (fixed at bottom)
```

## Wallpaper

The wallpaper is modular — `wallpaperModule` selects the renderer. `Desktop`
mounts the live shader canvas as a third branch and clears its CSS background
for it; static images and gradients keep their CSS background. See
[[wallpaper-system]].

## Window snapping

Windows dragged to a viewport edge or corner snap to a tile. The preview
rectangle is rendered in a portal above the window layer, and the resulting
geometry is persisted by the store. See [[window-snapping]].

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
- [[wallpaper-system]] — Wallpaper modules
- [[window-snapping]] — Aero-snap zones
