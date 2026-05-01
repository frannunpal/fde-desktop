---
title: FDE Desktop
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [fde-desktop, root, component]
sources: []
---

# FDE Desktop

Root component that orchestrates the entire desktop environment. Initializes stores, providers, and renders the main structure.

## Purpose

The FDE Desktop component provides:
- Store initialization
- Provider setup (theme, drag-drop, i18n)
- Main layout structure
- Runtime detection

## Structure

![FDE Desktop Structure](../assets/fde-desktop-structure.svg)

```
FdeDesktop
├── MantineProvider (theme)
├── DragDropProvider
├── I18nProvider
├── Desktop
│   ├── Wallpaper
│   ├── DesktopIcons
│   ├── Windows
│   └── Taskbar
└── Modals
```

## Initialization

1. Detect runtime (browser/docker/electron)
2. Initialize file system
3. Load persisted state
4. Setup HMR for Docker
5. Render desktop

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useDesktopStore` | Main state |
| `useSettingsStore` | User settings |
| `useOpenApp` | Open initial apps |

## Related

- [[desktop]] — Main area
- [[taskbar]] — Taskbar
- [[runtime-detection]] — Runtime flags
