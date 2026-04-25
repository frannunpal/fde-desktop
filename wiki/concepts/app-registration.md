---
title: App Registration
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [architecture, apps, registry]
sources: []
---

# App Registration

Apps are registered at three levels in FDE Desktop.

## Registration Levels

### 1. Core Apps (`CORE_REGISTRY`)
Built-in apps defined in `packages/core/src/constants/coreApps.ts`:
- Files, Settings, Notepad
- Image Viewer, PDF Viewer
- Terminal, Calendar, Wiki

### 2. User Apps (`userAppEntries`)
App-level apps from `src/Presentation/Components/Window/AppRegistry.tsx`:
- Welcome (portfolio)
- DOS Emulator
- Storybook

### 3. Custom Apps (`customAppStore`)
Runtime-registered apps via `registerCustomApp()`:
- Dynamic apps loaded at runtime
- HMR support for development

## Registration Flow

1. `initCoreRegistry()` — Initialize core apps
2. `initRegistry(userApps)` — Add user apps
3. `registerCustomApp()` — Add runtime apps

## Helper Functions

- `getAppComponent(id)` — Get component
- `isLazyApp(id)` — Check if lazy-loaded
- `getAppName(id)` — Get display name

## Related

- [[launcher]] — Shows registered apps
- [[custom-app-store]] — Dynamic apps
