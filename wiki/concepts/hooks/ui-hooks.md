---
title: UI Hooks
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [hooks, ui]
sources: []
---

# UI Hooks

Hooks for UI interactions.

## useNotifications

```typescript
const { show, dismiss } = useNotifications();
show({ title: 'Success', message: 'Saved!' });
```

## useClock

```typescript
const { time, date } = useClock();
```

## useCollapsible

```typescript
const { expanded, toggle } = useCollapsible(initialSet);
```

## Related

- [[taskbar]] — Uses clock
