# Docker Architecture

Complete guide to Docker architecture, deployment, and development in fran-desktop.

## Overview

fran-desktop runs in Docker with a multi-stage architecture that supports:

- **Development**: Hot reload, full dependencies, testing
- **Production**: Optimized builds, hybrid architecture with runtime capabilities

## Architecture Overview

### Multi-Stage Dockerfile

```
┌─────────────────────────────────────────────────────────────────┐
│                    Dockerfile.apps                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Stage 1a: deps (oven/bun:1.2)                                 │
│  ├─ Full dependencies (electron, playwright, testing)          │
│  └─ Used by: development                                       │
│                                                                 │
│  Stage 1b: deps-minimal (oven/bun:1.2)                         │
│  ├─ Filtered dependencies (no electron, playwright, tests)     │
│  └─ Used by: builder, build, production                        │
│                                                                 │
│  Stage 2: development (oven/bun:1.2)                          │
│  ├─ Full node_modules from deps                                │
│  ├─ Vite dev server (5173) + API server (3001)                 │
│  └─ Apps watcher for dynamic apps                              │
│                                                                 │
│  Stage 3: builder (oven/bun:1.2)                              │
│  ├─ Builds dynamic apps only                                   │
│  └─ Used for: CI/CD                                            │
│                                                                 │
│  Stage 4: build (oven/bun:1.2)                                 │
│  ├─ Compiles framework (Vite + TypeScript)                     │
│  ├─ Builds Storybook                                           │
│  └─ Builds dynamic apps                                        │
│                                                                 │
│  Stage 5: production (oven/bun:1.2 + supervisord)              │
│  ├─ Nginx (port 8080) - Static files (non-root)                │
│  ├─ API Server (port 3001) - Backend services                  │
│  ├─ Apps Watcher (with chokidar) - Rebuilds user apps         │
│  └─ Runs as 'bun' user (UID configurable)                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Dependency Filtering

Production builds exclude heavy dependencies:

| Excluded             | Reason                  | Size Saved |
| -------------------- | ----------------------- | ---------- |
| `electron`           | Only for desktop builds | ~300MB     |
| `electron-builder`   | Only for packaging      | ~50MB      |
| `@playwright/test`   | Only for E2E tests      | ~300MB     |
| `@testing-library/*` | Only for unit tests     | ~20MB      |
| `jsdom`              | Only for tests          | ~15MB      |
| `fake-indexeddb`     | Only for tests          | ~5MB       |

Total savings: **~700MB** per production build.

## Development Architecture

### Development Container (Stage 2)

```
┌─────────────────────────────────────────────────────────────────┐
│                    Development Container                        │
│                                                                 │
│  ┌─────────────────┐     ┌─────────────────────────────┐     │
│  │ Vite Dev Server │     │ Bun API Server              │     │
│  │ (Port 5173)     │     │ (Port 3001)                │     │
│  │                 │     │                             │     │
│  │ - React SPA     │     │ - REST /api/*              │     │
│  │ - Hot reload    │     │ - WebSocket /api/pty       │     │
│  │ - Proxy /api/*  │────▶│ - Filesystem operations    │     │
│  │                 │     │                             │     │
│  └─────────────────┘     └─────────────────────────────┘     │
│           │                           │                        │
│           └───────────┬───────────────┘                        │
│                       ▼                                          │
│              /app/workspace/                                     │
│              (Real filesystem)                                   │
└─────────────────────────────────────────────────────────────────┘
```

**Features:**

- Full test dependencies installed
- Hot reload for React code
- Real filesystem access via API
- WebSocket terminal (PTY)
- Apps watcher for dynamic apps

### Entrypoint: entrypoint.sh

The unified entrypoint handles both development and production modes based on `NODE_ENV`:

```sh
# 1. Inject Docker runtime flag
# Dev: /app/index.html
# Prod: /usr/share/nginx/html/index.html
sed -i 's/window.__IN_DOCKER__ = false;/window.__IN_DOCKER__ = true;/' $INDEX_HTML

# Development mode (NODE_ENV=development):
#   - Install dependencies (if needed)
#   - Build framework (if needed)
#   - Seed workspace
#   - Start apps watcher
#   - Start API server + Vite dev server

# Production mode (NODE_ENV=production):
#   - Start supervisord (nginx + API + watcher)
```

## Production Architecture

### Production Container (Stage 5)

```
┌─────────────────────────────────────────────────────────────────┐
│                    Production Container                          │
│                         (runs as 'bun' user)                    │
│                                                                 │
│  supervisord                                                    │
│  ├── nginx (port 8080)                                         │
│  │   ├── /           → static files (framework)                │
│  │   ├── /storybook/ → Storybook documentation                  │
│  │   ├── /dist-apps/ → Dynamic apps                            │
│  │   └── /api/*     → proxy to localhost:3001                  │
│  │                                                              │
│  ├── api-server (port 3001)                                    │
│  │   ├── REST API /api/fs/*                                    │
│  │   ├── WebSocket /api/pty                                    │
│  │   └── Filesystem operations                                 │
│  │                                                              │
│  └── apps-watcher (with chokidar)                               │
│      └── Rebuilds apps when ./apps/* changes                    │
│                                                                 │
│  External: port 5173 → Internal: port 8080                     │
│  User 'bun' (UID 1000 by default, configurable)                │
└─────────────────────────────────────────────────────────────────┘
```

**Features:**

- Optimized build (no test dependencies)
- Static files served by nginx (port 8080 internal)
- API server for backend functionality
- Apps watcher using chokidar for efficient file watching
- Workspace persistence via Docker volume
- **Runs as non-root user** (bun) for security
- **UID/GID configurable** to match host user for file permissions

### Supervisord Configuration

```ini
[supervisord]
nodaemon=true

[program:nginx]
command=nginx -g "daemon off;"
autostart=true
autorestart=true
priority=10

[program:api]
command=bun run /app/src/Server/index.ts
environment=PORT="3001",IN_DOCKER="true"
autostart=true
autorestart=true
priority=20

[program:watcher]
command=bun run /app/docker/apps-builder.ts --watch
environment=APPS_PATH="/app/apps",APPS_DIST="/app/dist-apps"
autostart=true
autorestart=true
priority=30
```

## Runtime Detection

### How It Works

The container sets `window.__IN_DOCKER__ = true` at runtime:

```html
<!-- index.html (default) -->
<script>
  window.__IN_DOCKER__ = false;
</script>

<!-- After entrypoint injection -->
<script>
  window.__IN_DOCKER__ = true;
</script>
```

### Detection API

```typescript
// src/Shared/Utils/getRuntime.ts
type Runtime = 'browser' | 'docker' | 'electron';

export function getRuntime(): Runtime {
  if (typeof window === 'undefined') return 'browser';
  if ((window as any).__IN_DOCKER__ === true) return 'docker';
  if (/Electron/i.test(navigator.userAgent)) return 'electron';
  return 'browser';
}
```

### Usage in Code

```typescript
// FileSystem adapter selection
import { IndexedDBFileSystem } from '@infrastructure/Adapters/IndexedDBFileSystem';
import { DockerFileSystemAdapter } from '@infrastructure/Adapters/DockerFileSystemAdapter';
import { isDocker } from '@shared/Utils/getRuntime';

function createFileSystemAdapter() {
  if (isDocker()) {
    return new DockerFileSystemAdapter();
  }
  return new IndexedDBFileSystem();
}
```

## File System Adapters

### Browser (IndexedDB)

```typescript
// IndexedDBFileSystem.ts
export class IndexedDBFileSystem implements IFileSystem {
  // Uses browser's IndexedDB for persistence
  // No real filesystem access
}
```

### Docker (REST API)

```typescript
// DockerFileSystemAdapter.ts
export class DockerFileSystemAdapter implements IFileSystem {
  async createFile(name: string, content: string) {
    await fetch('/api/fs', {
      method: 'POST',
      body: JSON.stringify({ path: name, content }),
    });
  }

  async readFile(path: string) {
    const response = await fetch(`/api/fs?action=read&path=${path}`);
    return response.text();
  }

  // Maps to real filesystem at /app/workspace
}
```

## REST API Endpoints

### Filesystem API

| Method | Endpoint                         | Description           |
| ------ | -------------------------------- | --------------------- |
| GET    | `/api/fs?action=readdir&path=/`  | List directory        |
| GET    | `/api/fs?action=read&path=/file` | Read file             |
| GET    | `/api/fs?action=stat&path=/path` | Get metadata          |
| POST   | `/api/fs`                        | Create/write file     |
| PUT    | `/api/fs`                        | Create directory      |
| DELETE | `/api/fs?path=/path`             | Delete file/directory |

### WebSocket PTY

```javascript
const ws = new WebSocket('ws://localhost:5173/api/pty');

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'start', cwd: '/' }));
};

ws.onmessage = event => {
  console.log(event.data); // Shell output
};

// Send input
ws.send(JSON.stringify({ type: 'input', data: 'ls\n' }));
```

## Named Volumes

### Purpose

Named volumes persist data between container restarts while providing isolation from the host:

```yaml
volumes:
  # Named volumes (managed by Docker)
  node_modules:/app/node_modules   # Dependencies
  dist:/app/dist                    # Build output
  dist-apps:/app/dist-apps          # Dynamic apps
  workspace:/app/workspace          # User files

  # Bind mounts (synced with host)
  - ./src:/app/src                  # Hot reload
  - ./public:/app/public            # Static assets
```

### Volume Persistence

```bash
# List volumes
docker volume ls

# Inspect a volume
docker volume inspect fran-desktop_workspace

# Copy files from volume
docker cp fran-desktop-prod-1:/app/workspace/. ./backup/

# Remove volumes (WARNING: destroys data)
docker compose down -v
```

## Build Optimization

### Layer Caching

Dockerfile layers are ordered from least to most frequently changed:

```dockerfile
# 1. Dependencies (cached if package.json unchanged)
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# 2. Source code (rebuilds on change)
COPY src src
COPY public public
# ...

# 3. Build
RUN bun run build
```

### .dockerignore

Excludes unnecessary files:

```dockerignore
# Dependencies
node_modules

# Build outputs
dist
dist-apps

# Development
.git
.husky
*.md
!README.md

# IDE
.vscode
.idea

# Test
coverage
test-results

# Electron
electron
```

## Debugging

### Check Container Status

```bash
docker compose ps
docker compose logs dev --tail 100
docker compose exec dev sh
```

### Verify Runtime

```bash
# Check Docker flag
docker compose exec dev cat index.html | grep IN_DOCKER

# Check API
curl http://localhost:5173/api/runtime

# Test filesystem
curl 'http://localhost:5173/api/fs?action=readdir&path=/'
```

### Full Reset

```bash
docker compose down -v          # Stop and remove volumes
docker compose build --no-cache # Rebuild from scratch
docker compose up dev           # Start fresh
```

## Next Steps

- [Development workflow](./development.md)
- [Production deployment](./production.md)
- [Troubleshooting](./troubleshooting.md)
