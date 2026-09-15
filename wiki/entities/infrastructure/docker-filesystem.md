---
title: Docker File System
created: 2025-01-23
updated: 2026-09-13
type: entity
tags: [filesystem, infrastructure, docker]
sources: []
---

# Docker File System

File system adapter using REST API for Docker mode. Communicates with Bun server.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/fs/*` | Read file/directory |
| POST | `/fs/*` | Write file |
| DELETE | `/fs/*` | Delete file/directory |
| PUT | `/fs/*` | Create directory |

## File Upload

Uses multipart/form-data for binary content.

## Error contract

Node ids are resolved back to paths through the adapter's `pathToId` map. `delete` (like
`move`) **throws** — with a notification surfaced by the caller — when the id cannot be
resolved or the server answers with a non-2xx status. Silently skipping the server call is
not an option: the UI optimistically drops the node, so a swallowed failure looks like a
successful delete while the file survives on disk.

## Related

- [[indexeddb-filesystem]] — Browser alternative
- [[bun-server]] — Server implementation
- [[desktop-store]] — `initFs` only re-initializes when the active user changes
