---
title: Window Snapping (Aero Snap)
created: 2026-09-10
updated: 2026-09-10
type: concept
tags: [snapping, window, window-manager]
sources: [packages/core/src/domain/windowSnapping.ts, packages/core/src/stores/desktopStore.ts, packages/core/src/components/Window/Window.tsx, packages/core/src/infrastructure/adapters/WindowManagerAdapter.ts]
---

# Window Snapping (Aero Snap)

Dragging a [[window]] against a screen edge or corner arms a **snap zone**: on
release the window is resized to a predefined tile. Implemented 2026-09-10
(roadmap **F2.1**).

## Zone model

The zone logic is a **pure domain module** —
`packages/core/src/domain/windowSnapping.ts` — with no React or store
dependency, so [[desktop-store]] and [[window]] share exactly the same maths.

```typescript
type SnapZone =
  | 'left' | 'right' | 'maximized'
  | 'top-left' | 'top-right'
  | 'bottom-left' | 'bottom-right';
```

| Input | Zone |
| ----- | ---- |
| Pointer ≤ 20px from left edge | `left` (left half) |
| Pointer ≤ 20px from right edge | `right` (right half) |
| Pointer ≤ 20px from top edge (non-corner band) | `maximized` |
| Left/right edge within the top 25% of the height | `top-left` / `top-right` |
| Left/right edge within the bottom 25% of the height | `bottom-left` / `bottom-right` |

Constants:

- `SNAP_EDGE_THRESHOLD = 20` — px from a viewport edge that arms a zone.
- `SNAP_CORNER_RATIO = 0.25` — fraction of the viewport height used as the top
  and bottom corner bands.

`detectSnapZone(pointerX, pointerY, viewport)` returns the armed zone or
`null`; `readPointerPosition(event)` normalises mouse/touch events from
react-rnd. All coordinates are relative to the desktop area (the Rnd parent,
tracked as `viewportWidth` / `viewportHeight`).

## Geometry

`getSnapGeometry(zone, viewport)` returns `{ x, y, width, height }`. Halves are
rounded so left/right tiles never leave a 1px seam:

| Zone | Geometry |
| ---- | -------- |
| `left` | `x=0, y=0, w=⌊W/2⌋, h=H` |
| `right` | `x=W-⌊W/2⌋, y=0, w=⌊W/2⌋, h=H` |
| `maximized` | `x=0, y=0, w=W, h=H` |
| `top-left` | `x=0, y=0, w=⌊W/2⌋, h=⌊H/2⌋` |
| `top-right` | `x=W-⌊W/2⌋, y=0, …` |
| `bottom-left` | `x=0, y=H-⌊H/2⌋, …` |
| `bottom-right` | `x=W-⌊W/2⌋, y=H-⌊H/2⌋, …` |

## Store integration

[[desktop-store]] keeps a **transient** map of snapped windows and two actions:

```typescript
snappedWindows: Record<string, SnappedWindow>; // { zone, previous }
snapWindow: (id: string, zone: SnapZone) => void;
restoreSnappedWindow: (id: string) => void;
```

- `snapWindow` computes the geometry, calls the [[window-manager-adapter]]
  (`applyGeometry`) and persists `x/y/width/height` plus `state`
  (`'maximized'` for the top edge, `'normal'` otherwise) in `windows`.
- **Re-snap preserves the first geometry:** `previous` is only written the first
  time a window snaps, so dragging a snapped window to another zone still
  restores its original size on unsnap.
- `restoreSnappedWindow` applies `previous` (or the current geometry when the
  window was merely maximized) and drops the entry from `snappedWindows`.

## Window component

`components/Window/Window.tsx` wires the zones into the drag lifecycle:

- `onDragStart` restores a snapped/maximized window to its previous size —
  maximized windows stay draggable precisely so they can be dragged off the
  top edge.
- `onDrag` calls `detectSnapZone` and stores the armed zone in local state.
- `onDragStop` calls `snapWindow(id, zone)`; without a zone the plain
  `moveWindow` position wins.
- While a zone is armed, a preview rectangle is rendered in a `createPortal`
  to `document.body` (`data-testid="snap-preview"`, `data-snap-zone=<zone>`,
  `aria-label={t('window.snapPreview')}`) so no window stacking context can
  clip it.

## Adapter

`WindowManagerAdapter.applyGeometry(id, geometry, state)` is the atomic
mutation used by both actions — position, size and window state change in a
single call instead of separate `moveWindow` + `resizeWindow` round-trips. See
[[window-manager-adapter]].

## Verified behaviour

Live check with a window dragged to the edges:

| Drag | Result |
| ---- | ------ |
| Left edge | `x=0`, `w=viewportWidth/2` |
| Right edge | `x=viewportWidth/2`, `w=viewportWidth/2` |

## Related

- [[window]] — Snapped component
- [[desktop-store]] — Snap state and actions
- [[window-manager-adapter]] — Atomic geometry mutation
- [[window-hooks]] — Other window lifecycle hooks
