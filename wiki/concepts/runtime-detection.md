---
title: Runtime Detection
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [runtime, environment]
sources: []
---

# Runtime Detection

FDE Desktop detects the runtime environment at startup.

## Runtime Types

| Type | Description |
|------|-------------|
| `browser` | Standalone browser mode |
| `docker` | Docker container |
| `electron` | Electron app |

## Detection

```typescript
const isInDocker = window.__FDE_IN_DOCKER__;
const isDev = window.__IS_DEV__;
```

## Features by Runtime

### Browser
- IndexedDB file system
- No terminal/code-server

### Docker
- REST API file system
- Terminal via WebSocket PTY
- VS Code via code-server

## Related

- [[docker-overview]] — Docker setup
- [[indexeddb-filesystem]] — Browser storage
