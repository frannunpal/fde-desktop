---
title: Files App
created: 2025-01-23
updated: 2026-07-06
type: entity
tags: [files-app, core-app]
sources:
  [
    packages/core/src/components/Apps/FilesApp/FilesApp.tsx,
    packages/core/src/components/Apps/FilesApp/FilesApp.module.css,
  ]
---

# Files App

File explorer with navigation toolbar, breadcrumb trail, sidebar folder tree, and drag & drop support.

## Features

- **Navigation toolbar** — Home (🏠), Back (←), Forward (→), Up (↑), Search
- **Breadcrumb navigation** — Clickable path with Home as root
- **Sidebar folder tree** — Hierarchical folder navigation
- **Drag & drop** — File operations with drop zones
- **Context menu** — File/folder actions
- **Search** — Case-insensitive name filtering with clear button (✕)
- **Keyboard shortcuts** — Alt+←/→/↑ for navigation, Ctrl+F for search focus

## Navigation Toolbar

| Button | Action | Disabled when |
|--------|--------|---------------|
| 🏠 Home | Navigate to root | Already at root |
| ← Back | Go to previous folder | No history |
| → Forward | Go to next folder | No forward history |
| ↑ Up | Go to parent folder | Already at root |
| 🔍 Search | Filter files by name | — |
| ✕ Clear | Clear search query | Search is empty |

### History Navigation

The toolbar maintains a navigation history stack:

```typescript
const [history, setHistory] = useState<string[]>(['__root__']);
const [historyIndex, setHistoryIndex] = useState(0);
const historyIndexRef = useRef(historyIndex);
```

- `pushHistory` — Adds current folder to history (uses ref to avoid stale closures)
- `handleBack` — Decrements history index
- `handleForward` — Increments history index
- `handleUp` — Navigates to parent folder

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Alt+← | Back |
| Alt+→ | Forward |
| Alt+↑ | Up |
| Ctrl+F | Focus search input |

## Props

Uses standard `WindowContentProps` from window wrapper. Accepts `contentData.initialFolderId` to open in a specific folder.

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useFileOperations` | File CRUD operations |
| `useFileNavigation` | Path navigation |
| `useDragDrop` | Drag & drop handling |
| `useNotifications` | Toast notifications |
| `useOpenApp` | Open files in their associated app |

## Related

- [[indexeddb-filesystem]] — Browser storage
- [[docker-filesystem]] — Docker storage
- [[file-hooks]] — File hooks
