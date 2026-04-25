---
title: Desktop Icon
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [desktop-icon, component]
sources: []
---

# Desktop Icon

Draggable icon on the desktop. Supports double-click to open, right-click for context menu.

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
}
```

## Behavior

- Double-click opens app or file
- Drag to reposition
- Right-click shows context menu
- Multi-select with Shift/Ctrl

## Related

- [[desktop]] — Container
- [[drag-and-drop]] — Drag behavior
