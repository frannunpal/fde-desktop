---
title: Files App
created: 2025-01-23
updated: 2026-09-10
type: entity
tags: [files-app, core-app]
sources: [packages/core/src/components/Apps/FilesApp/FilesApp.tsx, packages/core/src/components/Apps/FilesApp/components/FileList.tsx, packages/core/src/interfaces/IFileListProps.ts]
---

# Files App

File explorer component with navigation, breadcrumb trail, and drag & drop support.

## Features

- Virtualized file list (large directories)
- Breadcrumb navigation
- Drag & drop file operations
- Context menu for file actions
- List / grid view modes (see below)
- Create folder/file actions

## View Modes

Added 2026-09-10 (roadmap **F2.19**). `FilesApp` holds a local, per-window
`viewMode: 'list' | 'grid'` state — deliberately not persisted in a shared
store, so two Windows can show different layouts.

```typescript
export type FileViewMode = 'list' | 'grid';
```

The toolbar toggle is an `ActionIcon` with:

- `data-testid="files-view-toggle"`
- `aria-pressed={viewMode === 'grid'}`
- `aria-label` from `apps` i18n — `files.toolbar.gridView` /
  `files.toolbar.listView`
- a `▦` / `☰` glyph reflecting the *target* mode

`FileList` receives the mode via `viewMode` (`FileListProps` /
`FileListItemProps`, default `'list'`):

| Mode | Rendering |
| ---- | --------- |
| `list` | Compact icon + name rows (legacy behaviour, container class `grid`) |
| `grid` | Cards (`cardGrid`) with a thumbnail block, the name below it, and the same drag/context-menu wiring |

In grid mode each entry renders a thumbnail (`files-thumbnail-<id>`) by
resolving the node URL through `useResolvedUrl`. Only image files qualify —
`isImageFile(node)` requires `node.url` plus an image MIME type (the same
predicate the `image-viewer` handler uses) — everything else falls back to the
type icon rendered by `FileIcon`.

## Props

Uses standard `WindowContentProps` from window wrapper.

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useFileOperations` | File CRUD operations |
| `useFileNavigation` | Path navigation |
| `useDragDrop` | Drag & drop handling |
| `useResolvedUrl` | Image thumbnails in grid mode |

## Related

- [[indexeddb-filesystem]] — Browser storage
- [[docker-filesystem]] — Docker storage
- [[file-hooks]] — File hooks (incl. `useResolvedUrl`)
- [[i18n]] — `apps` namespace for the view-toggle labels
