---
title: Docker File System
created: 2025-01-23
updated: 2026-05-13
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

## Related

- [[indexeddb-filesystem]] — Browser alternative
- [[bun-server]] — Server implementation
