---
title: IndexedDB File System
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [filesystem, infrastructure]
sources: []
---

# IndexedDB File System

File system adapter using IndexedDB for browser mode. Implements the same interface as REST API adapter.

## Features

- Full CRUD operations
- Directory structure
- File content storage
- Metadata tracking

## Interface

```typescript
interface FileSystemAdapter {
  readFile(path: string): Promise<Blob>;
  writeFile(path: string, content: Blob): Promise<void>;
  deleteFile(path: string): Promise<void>;
  listDir(path: string): Promise<FileInfo[]>;
  createDir(path: string): Promise<void>;
  deleteDir(path: string): Promise<void>;
}
```

## Related

- [[docker-filesystem]] — Docker alternative
- [[file-hooks]] — File hooks
