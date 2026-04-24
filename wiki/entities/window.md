---
title: Window
created: 2025-01-23
updated: 2025-01-23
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

## Related

- [[desktop]] — Container
- [[taskbar]] — Window buttons
- [[window-hooks]] — Window management hooks
