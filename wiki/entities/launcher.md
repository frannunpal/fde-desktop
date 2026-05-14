---
title: Launcher
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [launcher, component, fde-desktop]
sources: []
---

# Launcher

Component that represents the application launcher menu. Provides quick access to all installed apps with search and organized folders.

## Purpose

The Launcher component provides:
- Searchable app list
- Organized folder sections
- Custom app support
- Keyboard navigation (Escape to close)

## Props

```typescript
interface LauncherProps {
  fcIcon?: string;  // Default: 'FcDebian'
  onContextMenu?: (e: React.MouseEvent) => void;
}
```

## Behavior

1. Click launcher button to open/close
2. Type to search apps
3. Click app to open it
4. Press Escape to close
5. Click outside to close

## Subcomponents

- `CollapsibleSection` — Expandable folder sections
- `AppButton` — Individual app button
- `TextInput` — Search input

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useOpenApp` | Open apps from launcher |
| `useDesktopStore` | Launcher folders, custom apps |
| `useSettingsStore` | Theme colors |
| `useAppName` | Translate app names |

## Related

- [[taskbar]] — Container component
- [[app-registration]] — How apps are registered
- [[custom-app-store]] — Dynamic apps
