---
title: App Management Hooks
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [hooks, apps]
sources: []
---

# App Management Hooks

Hooks for opening and managing applications.

## useOpenApp

Opens an app programmatically.

```typescript
const openApp = useOpenApp();
openApp('notepad');
openApp('files', { position: { x: 100, y: 50 } });
```

## useAppName

Gets the translated display name for an app.

```typescript
const name = useAppName('files'); // "Files" or translated
```

## useFdeAPI

Access the public FDE API for custom apps.

```typescript
const api = useFdeAPI();
api.openApp('files');
api.closeWindow(windowId);
api.showNotification({ title: 'Done' });
```

## useCustomAppHMR

Hot Module Replacement for custom apps in Docker.

```typescript
useCustomAppHMR(appId, (manifest) => {
  // Re-render app
});
```

## Related

- [[app-registration]] — How apps are registered
- [[fde-api-adapter]] — API implementation
