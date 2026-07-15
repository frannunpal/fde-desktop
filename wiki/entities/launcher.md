---
title: Launcher
created: 2025-01-23
updated: 2026-07-14
type: entity
tags: [launcher, component, fde-desktop, redesigned]
sources:
  [
    packages/core/src/components/Launcher/Launcher.tsx,
    packages/core/src/components/Launcher/Launcher.module.css,
    packages/core/src/hooks/useSearchFilter.ts,
  ]
---

# Launcher

Application launcher with fuzzy search, category chips, keyboard navigation, sidebar with pinned apps, and Linear-inspired design.

## Purpose

The Launcher provides:
- Fuzzy search across all apps (supports typos, partial matches, and multilingual)
- Category chips (All, Social Links, Office and media, Programming, Games) for filtering
- Keyboard navigation (↑↓ to navigate, Enter to open, Esc to close)
- Suggestions when no results match
- Footer with keyboard shortcut hints and app count
- **Sidebar** with rotated username, pinned apps, and user avatar with logout
- **Pin/Unpin** apps via right-click context menu
- **Multilingual fuzzy search** — searches app.id, app.name, and translated name

## Props

```typescript
interface LauncherProps {
  fcIcon?: string;  // Default: 'FcDebian'
  onContextMenu?: (e: React.MouseEvent) => void;
}
```

## Behavior

1. Click launcher button (🔍 in taskbar) to open panel
2. Panel slides in with animation (420px wide, max 480px height)
3. Type to fuzzy-search — matches partial words, typos, and translated names
4. Click category chips to filter by folder
5. ↑↓ to navigate items, Enter to open, Esc to close
6. Click outside panel to close
7. "Browse all →" button appears when search has no results
8. **Right-click** any app → "Pin App" / "Unpin App" context menu
9. **Pinned apps** appear in sidebar with tooltip, click to open
10. **Right-click** pinned icon → "Unpin App" context menu
11. **Logout** via avatar popover → confirmation modal

## Sidebar Layout

```
┌──────┐
│      │  ← empty space
│ ──── │
│  PEPE│  ← username rotated 180°, accent color
│  ⚙️  │  ← pinned apps (Settings always pinned)
│  (F) │  ← avatar with popover (logout)
└──────┘
```

## Subcomponents

- `AppButton` — Individual app button with icon, name, and right-click context menu (Pin/Unpin)
- `PinnedIcon` — Pinned app icon in sidebar with tooltip and right-click context menu (Unpin)
- `TextInput` — Search input with autofocus
- Category chips — Horizontal scrollable pill buttons (scrollbar hidden)

## Context Menu System

- **AppButton** uses `Portal` + `position: fixed` for context menu (avoids backdrop-filter clipping)
- **PinnedIcon** uses `Portal` + `position: fixed` for context menu
- Both use `data-context-menu="true"` attribute to prevent `handleMouseDown` from closing the launcher
- Custom events `close-app-context` and `close-pinned-context` ensure only one menu is open at a time
- Tooltip is disabled (`disabled={pinnedCtxOpen}`) when context menu is open to avoid z-index overlap

## Store State

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `pinnedApps` | `string[]` | `['settings']` | App IDs pinned to sidebar |
| `pinApp(appId)` | function | — | Add app to pinned list |
| `unpinApp(appId)` | function | — | Remove app from pinned list |

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useOpenApp` | Open apps from launcher |
| `useDesktopStore` | Launcher folders, custom apps, pinned apps |
| `useSearchFilter` | Fuzzy search with scoring (multilingual) |
| `useAppName` | Translate app names |
| `useAnimationDuration` | Panel animation timing + pinned section animation |

## CSS Architecture

- Panel: `position: fixed`, `backdrop-filter: blur(24px)`, multi-layer box-shadow (Raycast-style)
- Chips: `overflow-x: auto` with `scrollbar-width: none` (hidden scrollbar)
- App items: `gap: 10px`, `padding: 8px 10px`, icon background `rgba(255,255,255,0.04)`
- Footer: `flex-shrink: 0` with keyboard shortcut `<kbd>` elements
- Sidebar: 52px wide, `flex-direction: column`, `justify-content: flex-start`
- Pinned section: `margin-top: auto` to stick to bottom, `AnimatePresence` for expand/collapse animation
- Context menu: `position: fixed` via `Portal`, `z-index: 999999`

## Related

- [[taskbar]] — Container component
- [[app-registration]] — How apps are registered
- [[custom-app-store]] — Dynamic apps
- [[desktop-store]] — pinnedApps state
