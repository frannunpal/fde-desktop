---
title: Window
created: 2025-01-23
updated: 2026-09-10
type: entity
tags: [window, component, fde-desktop]
sources: []
---

# Window

Component that represents a draggable, resizable application window. Contains the app content, title bar, and window controls.

## Purpose

The Window component provides:
- Draggable title bar
- Resizable borders
- Minimize/Maximize/Close buttons
- Focus management
- Z-index ordering

## Props

Windows are created via `openWindow()` from `desktopStore`, not directly.

## Window Entity

```typescript
interface WindowEntity {
  id: string;
  title: string;
  content: string;  // App ID
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  isMinimized: boolean;
  isMaximized: boolean;
  icon?: string;
  fcIcon?: string;
}
```

## Behavior

- Click title bar to drag
- Drag borders/corners to resize
- Click to bring to front (focus)
- Double-click title bar to maximize
- Minimize hides to taskbar
- Drag to a viewport edge/corner to snap (see below)

## Snapping

`Window.tsx` drives the aero-snap lifecycle:

| Handler | Behaviour |
| ------- | --------- |
| `onDragStart` | Restores a snapped or maximized window to its previous geometry |
| `onDrag` | `detectSnapZone` arms a zone from the pointer position |
| `onDragStop` | `snapWindow(id, zone)` applies it; otherwise `moveWindow` keeps the plain drag |

While a zone is armed the component renders a preview rectangle through
`createPortal` to `document.body` (`data-testid="snap-preview"`,
`data-snap-zone`, `aria-label={t('window.snapPreview')}`).

Maximized windows remain draggable **on purpose** — that is how the user drags
them off the top edge to restore them. See [[window-snapping]] for the zone
thresholds and geometry, and [[window-manager-adapter]] for `applyGeometry`.

## Implementation Notes

### react-rnd dragHandleClassName

> **CRITICAL:** `dragHandleClassName` must receive a SINGLE class name. CSS Modules `composes` concatenates multiple classes, which breaks react-rnd's drag detection.

**Wrong:**
```tsx
// titleBar class uses composes, returns "titleBar flexRow"
dragHandleClassName={classes.titleBar}  // BREAKS!
```

**Correct:**
```css
/* Create a dedicated class without composes */
.dragHandle {
  touch-action: none;
}
```
```tsx
dragHandleClassName={classes.dragHandle}  // Single class
```

### Traffic Light Controls

Window control buttons (macOS style) have standardized size of **14px** via `TRAFFIC_LIGHT_SIZE` constant in `WindowControlStyles.tsx`.

### TitleBar Sizing

- `min-height: 48px` (not fixed height)
- Uniform `padding: 10px` on all sides
- `align-items: center` for vertical centering

## Related

- [[desktop]] — Container
- [[taskbar]] — Window buttons
- [[window-hooks]] — Window management hooks
- [[desktop-icon]] — Also uses positioning logic
- [[window-snapping]] — Aero-snap zones
- [[window-manager-adapter]] — Geometry application
