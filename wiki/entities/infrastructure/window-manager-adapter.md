---
title: Window Manager Adapter
created: 2025-01-23
updated: 2026-09-10
type: entity
tags: [window-manager, infrastructure]
sources: [packages/core/src/infrastructure/adapters/WindowManagerAdapter.ts, packages/core/src/interfaces/IWindowManager.ts]
---

# Window Manager Adapter

Window geometry and z-index/focus management for [[window]] instances.

## Strategy

- Active window = highest z-index
- Click to bring to front
- Minimize removes from stack

## Interface

```typescript
interface IWindowManager {
  // ...
  applyGeometry(id: string, geometry: SnapGeometry, state: WindowState): void;
}
```

## applyGeometry

Added 2026-09-10 for [[window-snapping]]. `applyGeometry(id, geometry, state)`
applies position, size **and** window state in a single call — used by
`snapWindow` / `restoreSnappedWindow` so a snap is one atomic mutation instead
of a `move` followed by a `resize` (which would emit two intermediate layouts
and could interleave with focus handling).

```typescript
windowManager.applyGeometry(id, geometry, 'normal' | 'maximized');
```

## Related

- [[window]] — Window entity
- [[window-snapping]] — Snap zones, geometry and the store actions that call this
- [[desktop-store]] — Owns `windows` / `snappedWindows`
