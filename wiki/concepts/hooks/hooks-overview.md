---
title: Hooks Overview
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [hooks, overview]
sources: []
---

# Hooks Overview

FDE Desktop provides 48 custom hooks organized in 11 categories.

## Categories

### App Management
- `useOpenApp` — Open apps programmatically
- `useAppName` — Get translated app name
- `useFdeAPI` — Access FDE API
- `useCustomAppHMR` — HMR for custom apps

### Window Management
- `useCloseInterceptor` — Intercept window close
- `useWindowButtonRegistry` — Custom window buttons
- `useAppReady` — Notify app is ready

### File Operations
- `useFileOperations` — CRUD operations
- `useFolderName` — Get folder names
- `useResolvedUrl` — Resolve file URLs

### Drag & Drop
- `useDraggableItem` — Make items draggable
- `useDroppableArea` — Create drop zones
- `useWindowDropZone` — Window as drop target

### UI
- `useNotifications` — Show notifications
- `useSystemTheme` — System theme detection
- `useClock` — Live clock

## Naming Convention

All hooks start with `use` followed by descriptive name:
- `use<State/Entity><Action>` — e.g., `useDesktopStore`
- `use<Feature>` — e.g., `useOpenApp`

## Related

- [[app-management-hooks]] — App hooks
- [[window-hooks]] — Window hooks
