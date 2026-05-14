---
title: Runtime Detection
created: 2025-01-23
updated: 2026-05-13
type: concept
tags: [runtime, environment, tauri]
sources: []
---

# Runtime Detection

FDE Desktop detects the runtime environment at startup.

## Runtime Types

| Type | Description |
|------|-------------|
| `browser` | Standalone browser mode |
| `docker` | Docker container |
| `tauri` | Tauri desktop app |

## Detection

```typescript
import { isTauri } from '@fde-desktop/fde-core';

// Tauri detection
if (isTauri()) {
  // Running as Tauri desktop app
}

// Docker detection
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

### Tauri
- System WebView (native performance)
- External links open in system browser
- Bundle sizes: ~19MB (deb/rpm), ~117MB (AppImage)

## Build Notes (Arch Linux)

For AppImage builds on rolling release distros (Arch, Fedora), use:

```bash
NO_STRIP=true bun run tauri:build
```

This fixes `linuxdeploy` incompatibility with `.relr.dyn` ELF sections.

## Related

- [[docker-overview]] — Docker setup
- [[indexeddb-filesystem]] — Browser storage