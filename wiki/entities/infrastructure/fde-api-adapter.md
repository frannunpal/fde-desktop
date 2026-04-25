---
title: FDE API Adapter
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [api, infrastructure]
sources: []
---

# FDE API Adapter

Public API exposed on `window.__FDE_API__` for custom apps.

## Methods

```typescript
interface FdeAPI {
  openApp(appId: string, options?): void;
  closeWindow(windowId: string): void;
  showNotification(notification): void;
  getFileSystem(): FileSystemAdapter;
  registerCustomApp(manifest): void;
  getTheme(): ThemeMode;
  onThemeChange(callback): void;
}
```

## Usage in Custom Apps

```typescript
const api = window.__FDE_API__;
api.openApp('files');
api.showNotification({ title: 'Hello!' });
```

## Related

- [[app-management-hooks]] — useFdeAPI hook
- [[custom-app-store]] — Custom app registration
