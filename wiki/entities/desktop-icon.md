---
title: Desktop Icon
created: 2025-01-23
updated: 2026-07-06
type: entity
tags: [desktop-icon, component]
sources:
  [
    packages/core/src/components/DesktopIcon/DesktopIcon.tsx,
    packages/core/src/components/DesktopIcon/DesktopIcon.module.css,
  ]
---

# Desktop Icon

Draggable icon on the desktop. Supports single-click selection, double-click to open, right-click for context menu, and an open-app indicator.

## Entity

```typescript
interface DesktopIconEntity {
  id: string;
  appId?: string;  // Link to app
  x: number;
  y: number;
  icon: string;
  fcIcon?: string;
  name: string;
  url?: string;  // For files
  nodeId?: string;  // For filesystem nodes
}
```

## Behavior

- **Single click** — Selects icon (blue outline highlight)
- **Double click** (<500ms, same position) — Opens app or file
- **Drag** — Reposition on desktop
- **Right-click** — Shows context menu
- **Enter key** — Opens selected app

## Open App Indicator (I6B)

When an app has an open window, a pill-shaped indicator appears below the icon:

```css
.openDot {
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  width: 14px;
  height: 4px;
  border-radius: 2px;
  background: #ffffff;
  mix-blend-mode: difference;  /* Always visible on any wallpaper */
  animation: indicatorPulse 2s ease-in-out infinite;
}
```

- **Visible** when app has an open window (including minimized)
- **Hidden** for file icons (not app shortcuts)
- **Hidden** when app has no open windows
- **mix-blend-mode: difference** ensures visibility on any wallpaper color
- **Pulse animation** — subtle opacity oscillation (1 → 0.6 → 1)

## Tooltip (I6C)

Hovering over an icon shows a tooltip "Double-click to open" after 400ms.

## Implementation Notes

> **CRITICAL:** The icon container MUST have `position: absolute` for `left`/`top` inline styles to work. Using `position: relative` will cause icons to stack at (0,0).

CSS Modules class uses composes pattern:
```css
.iconContainer {
  composes: flexColumnCenter absolute pointer noSelect;
}
```

The `absolute` keyword is essential — `left` and `top` props from `x`/`y` entity values require absolute positioning.

## Related

- [[desktop]] — Container
- [[drag-and-drop]] — Drag behavior
- [[window]] — Also uses react-rnd for dragging
