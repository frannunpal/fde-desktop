---
title: Files App
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [files-app, core-app]
sources: []
---

# Files App

File explorer component with navigation, breadcrumb trail, and drag & drop support.

## Features

- Virtualized file list (large directories)
- Breadcrumb navigation
- Drag & drop file operations
- Context menu for file actions
- Multiple view modes (grid/list)
- Create folder/file actions

## Props

Uses standard `WindowContentProps` from window wrapper.

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useFileOperations` | File CRUD operations |
| `useFileNavigation` | Path navigation |
| `useDragDrop` | Drag & drop handling |

## Related

- [[indexeddb-filesystem]] — Browser storage
- [[docker-filesystem]] — Docker storage
- [[file-hooks]] — File hooks
