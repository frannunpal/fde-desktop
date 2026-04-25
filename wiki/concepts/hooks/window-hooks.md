---
title: Window Hooks
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [hooks, windows]
sources: []
---

# Window Hooks

Hooks for window management and lifecycle.

## useCloseInterceptor

Intercept window close to show confirmation.

```typescript
useCloseInterceptor((callback) => {
  if (hasUnsavedChanges) {
    showConfirmDialog().then(callback);
  } else {
    callback();
  }
});
```

## useWindowButtonRegistry

Add custom buttons to window title bar.

```typescript
const registerButton = useWindowButtonRegistry();
registerButton({
  id: 'save',
  icon: <SaveIcon />,
  onClick: handleSave,
  position: 'left',
});
```

## useAppReady

Notify parent that app content is ready.

```typescript
const { notifyReady, getContentData } = useAppReady();
useEffect(() => {
  notifyReady({ initialData });
}, []);
```

## Related

- [[window]] — Window entity
- [[close-modal-store]] — Close confirmation
