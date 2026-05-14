---
title: Drag Drop Hooks
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [hooks, drag-drop]
sources: []
---

# Drag Drop Hooks

Hooks for drag and drop interactions.

## useDraggableItem

```typescript
const { drag } = useDraggableItem({
  type: 'file',
  item: fileData,
});
```

## useDroppableArea

```typescript
const { drop, isOver } = useDroppableArea({
  accept: ['file'],
  onDrop: handleDrop,
});
```

## Related

- [[drag-and-drop]] — Overview
