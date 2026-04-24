---
title: File Hooks
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [hooks, files]
sources: []
---

# File Hooks

Hooks for file system operations.

## useFileOperations

```typescript
const { readFile, writeFile, delete, createDir } = useFileOperations();
```

## useResolvedUrl

```typescript
const url = useResolvedUrl(filePath); // blob: URL
```

## Related

- [[indexeddb-filesystem]] — Browser storage
