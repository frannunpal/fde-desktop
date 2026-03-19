# Docker Deep Dive

Complete guide to Docker architecture, deployment, and development in fran-desktop.

## Overview

fran-desktop runs in Docker with a dual-server architecture that enables:

- **Hot reload** of React code during development
- **Real filesystem access** through REST API
- **Terminal support** through WebSocket PTY
- **Runtime detection** to adapt behavior to container environment

## Architecture Overview

### Multi-Stage Dockerfile

```
┌─────────────────────────────────────────────────────────────────┐
│                    Dockerfile.apps                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Stage 1: development (oven/bun:1.2)                            │
│  ├─ Base: Bun runtime                                          │
│  ├─ Purpose: Development with hot reload                       │
│  ├─ Ports: 5173 (Vite) + 3001 (API)                            │
│  ├─ Volumes: src/, public/, apps/ mounted for hot reload      │
│  └─ Entrypoint: entrypoint.dev.sh                              │
│                                                                 │
│  Stage 2: builder (oven/bun:1.2)                               │
│  ├─ Purpose: Build dynamic apps only                           │
│  └─ Used for: CI/CD pipelines (optional)                       │
│                                                                 │
│  Stage 3: build (oven/bun:1.2)                                │
│  ├─ Purpose: Compile framework + apps                          │
│  └─ Output: dist/ and dist-apps/                               │
│                                                                 │
│  Stage 4: production (nginx:alpine)                            │
│  ├─ Purpose: Serve static files                                │
│  ├─ Ports: 80                                                  │
│  └─ Health: /health endpoint                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Dockerfile Structure

```dockerfile
# Stage 1: Development
FROM oven/bun:1.2 AS development
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN mkdir -p /app/workspace
COPY docker/entrypoint.dev.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 5173
ENV NODE_ENV=development \
    WORKSPACE_PATH=/app/workspace
CMD ["/entrypoint.sh"]

# Stage 3: Build for Production
FROM oven/bun:1.2 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build && bun run docker/apps-builder.ts

# Stage 4: Production
FROM nginx:alpine AS production
COPY --from=build /app/dist/ /usr/share/nginx/html/
COPY --from=build /app/dist-apps/ /usr/share/nginx/html/dist-apps/
COPY docker/nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
HEALTHCHECK CMD wget -q --spider http://localhost/health || exit 1
CMD ["nginx", "-g", "daemon off;"]
```

### docker-compose.yml

```yaml
services:
  dev:
    build:
      context: .
      dockerfile: docker/Dockerfile.apps
      target: development
    ports:
      - '5173:5173' # Vite dev server
      - '3001:3001' # Bun API server
    volumes:
      # Hot reload volumes
      - ./src:/app/src
      - ./public:/app/public
      - ./apps:/app/apps
      - ./package.json:/app/package.json
      - ./bun.lock:/app/bun.lock
      # Named volumes for persistence
      - node_modules:/app/node_modules
      - dist:/app/dist
      - dist-apps:/app/dist-apps
      - workspace:/app/workspace
    environment:
      - NODE_ENV=development
      - IN_DOCKER=true
      - WORKSPACE_PATH=/app/workspace

  prod:
    build:
      context: .
      dockerfile: docker/Dockerfile.apps
      target: production
    ports:
      - '80:80'
    restart: unless-stopped

volumes:
  node_modules:
  dist:
  dist-apps:
  workspace:
```

## Dual-Server Architecture

In development, two servers run simultaneously:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Docker Container                              │
│                                                                 │
│  ┌─────────────────┐     ┌─────────────────────────────┐     │
│  │ Vite Dev Server │     │ Bun API Server              │     │
│  │ (Port 5173)     │     │ (Port 3001)                │     │
│  │                 │     │                             │     │
│  │ - React SPA     │     │ - REST /api/fs/*           │     │
│  │ - Hot reload    │     │ - WebSocket /api/pty       │     │
│  │ - Proxy /api/*  │────▶│ - Runtime endpoint         │     │
│  │                 │     │                             │     │
│  └─────────────────┘     └─────────────────────────────┘     │
│           │                           │                        │
│           └───────────┬───────────────┘                        │
│                       ▼                                          │
│              /app/workspace/                                     │
│              (Real filesystem)                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Why Two Servers?

| Aspect       | Vite (5173)       | Bun API (3001)      |
| ------------ | ----------------- | ------------------- |
| Purpose      | React dev server  | Backend services    |
| Hot reload   | ✅ Yes            | ❌ No               |
| Filesystem   | Virtual (browser) | Real (container)    |
| Terminal PTY | ❌ No             | ✅ WebSocket        |
| Production   | Replaced by nginx | Integrated in image |

### Vite Proxy Configuration

```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true, // WebSocket support for PTY
      },
    },
  },
});
```

## Runtime Detection

### Injection Pattern

The container sets `window.__IN_DOCKER__ = true` at runtime:

```html
<!-- index.html (development) -->
<head>
  <script>
    window.__IN_DOCKER__ = false; // Default: browser
  </script>
</head>
```

```sh
# entrypoint.dev.sh
sed -i 's/window.__IN_DOCKER__ = false;/window.__IN_DOCKER__ = true;/' index.html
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

export function isDocker(): boolean {
  return getRuntime() === 'docker';
}
```

### Usage in Code

```typescript
// src/Presentation/Store/desktopStore.ts
import { IndexedDBFileSystem } from '@infrastructure/Adapters/IndexedDBFileSystem';
import { DockerFileSystemAdapter } from '@infrastructure/Adapters/DockerFileSystemAdapter';
import { isDocker } from '@shared/Utils/getRuntime';

function createFileSystemAdapter() {
  if (isDocker()) {
    return new DockerFileSystemAdapter();
  }
  return new IndexedDBFileSystem();
}

export const fileSystem = createFileSystemAdapter();
```

## FileSystem Adapters

### IFileSystem Interface

```typescript
// src/Shared/Interfaces/IFileSystem.ts
export interface IFileSystem {
  getNode(id: string): FSNode | undefined;
  getChildren(folderId: string): FSNode[];
  createFile(name: string, content: string, parentId: string | null): FileNode;
  createFolder(name: string, parentId: string | null): FolderNode;
  updateFile(id: string, content: string): FileNode;
  move(id: string, newParentId: string | null): FSNode;
  delete(id: string): void;
  getRootNodes(): FSNode[];
  getAllNodes(): FSNode[];
  initialize?(): Promise<void>;
}
```

### Adapter Selection

```
┌─────────────────────────────────────────────────────────────────┐
│                    Runtime Detection                             │
│                     getRuntime()                                │
│                          │                                       │
│           ┌──────────────┼──────────────┐                        │
│           ▼              ▼              ▼                        │
│       browser         docker        electron                    │
│           │              │              │                        │
│           ▼              ▼              ▼                        │
│   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│   │ IndexedDB    │ │ DockerFS     │ │ ElectronFS  │             │
│   │ Adapter      │ │ Adapter      │ │ Adapter     │             │
│   │              │ │              │ │             │             │
│   │ - IndexedDB │ │ - REST API   │ │ - Node fs   │             │
│   │ - Blob store │ │ - WebSocket  │ │ - electron  │             │
│   └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

### DockerFileSystemAdapter

```typescript
// src/Infrastructure/Adapters/DockerFileSystemAdapter.ts
export class DockerFileSystemAdapter implements IFileSystem {
  private nodes: Map<string, FSNode> = new Map();
  private ready = false;

  async initialize(): Promise<void> {
    const response = await fetch('/api/fs?action=readdir&path=/');
    if (response.ok) {
      const entries = await response.json();
      await this.syncFromServer(entries);
    }
    this.ready = true;
  }

  createFile(name: string, content: string, parentId: string | null): FileNode {
    const file = createFile(name, content, parentId);
    this.nodes.set(file.id, file);
    this.syncToServer('write', name, content);
    return file;
  }

  private async syncToServer(action: string, path: string, content?: string) {
    await fetch('/api/fs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, path, content }),
    });
  }
}
```

## REST API Endpoints

### Filesystem API

| Method | Endpoint                             | Description                 |
| ------ | ------------------------------------ | --------------------------- |
| GET    | `/api/fs?action=readdir&path=/path`  | List directory contents     |
| GET    | `/api/fs?action=read&path=/file.txt` | Read file content           |
| GET    | `/api/fs?action=stat&path=/path`     | Get file/directory metadata |
| GET    | `/api/fs?action=exists&path=/path`   | Check if path exists        |
| POST   | `/api/fs`                            | Create or write file        |
| PUT    | `/api/fs`                            | Create directory            |
| DELETE | `/api/fs?path=/path`                 | Delete file or directory    |

### Example Requests

```bash
# List root directory
curl 'http://localhost:5173/api/fs?action=readdir&path=/'

# Create a file
curl -X POST 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"test.txt","content":"Hello World"}'

# Read a file
curl 'http://localhost:5173/api/fs?action=read&path=/test.txt'

# Create a directory
curl -X PUT 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"my-folder"}'

# Delete a file
curl -X DELETE 'http://localhost:5173/api/fs?path=/test.txt'
```

### Runtime Info Endpoint

```bash
curl http://localhost:5173/api/runtime
# Response: {"docker":true,"workspace":"/app/workspace","version":"1.0.0"}
```

## WebSocket PTY

### Terminal Support

The API server provides WebSocket-based PTY (pseudo-terminal) support:

```typescript
// src/Server/routes/pty.ts
export function handlePTYConnection(ws: ServerWebSocket<PTYData>): void {
  ws.send(JSON.stringify({ type: 'ready', cwd: WORKSPACE_PATH }));

  ws.onmessage = async message => {
    const data = JSON.parse(message);

    switch (data.type) {
      case 'start':
        // Spawn shell process
        const ptyProcess = Bun.spawn({
          cmd: [data.shell || '/bin/sh'],
          cwd: data.cwd || '/app/workspace',
          stdin: 'pipe',
          stdout: 'pipe',
          stderr: 'pipe',
        });
        break;

      case 'input':
        // Send keystroke to shell
        ptyProcess.stdin.write(data.data);
        break;

      case 'kill':
        // Terminate shell
        ptyProcess.kill();
        break;
    }
  };
}
```

### Client-Side Usage

```typescript
const ws = new WebSocket('ws://localhost:5173/api/pty');

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'start', cwd: '/' }));
};

ws.onmessage = event => {
  // Output from shell
  console.log(event.data);
};

// Send input
ws.send(JSON.stringify({ type: 'input', data: 'ls -la\n' }));
```

## Entrypoint Script

### entrypoint.dev.sh

```sh
#!/bin/sh
set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

log() { printf "${GREEN}[Dev]${NC} %s\n" "$1"; }

# 1. Inject Docker runtime flag
log "Injecting Docker runtime flag..."
sed -i 's/window.__IN_DOCKER__ = false;/window.__IN_DOCKER__ = true;/' index.html

# 2. Install dependencies
log "Checking dependencies..."
if [ ! -d "node_modules/react" ]; then
  bun install --frozen-lockfile &
fi
wait

# 3. Build framework (if needed)
if [ ! -f "dist/index.html" ]; then
  log "Building framework..."
  bun run build
fi

# 4. Start apps watcher
log "Starting apps watcher..."
bun run docker/apps-builder.ts --watch &

# 5. Start servers
log "Starting development servers..."
export IN_DOCKER=true
export WORKSPACE_PATH=/app/workspace

# Start API server (background)
PORT=3001 bun run src/Server/index.ts &

# Start Vite dev server (foreground)
exec bun run dev --host
```

## Named Volumes

### Why Named Volumes?

Named volumes persist data between container restarts while providing isolation from the host:

```yaml
volumes:
  # Named volumes (managed by Docker)
  node_modules:/app/node_modules  # Dependencies
  dist:/app/dist                   # Build output
  dist-apps:/app/dist-apps          # Dynamic apps
  workspace:/app/workspace          # User files

  # Bind mounts (synced with host)
  - ./src:/app/src                 # Hot reload
  - ./public:/app/public           # Static assets
```

### Volume Persistence

```bash
# List volumes
docker volume ls

# Inspect a volume
docker volume inspect fran-desktop_workspace

# Copy files from volume to host
docker cp fran-desktop-dev-1:/app/workspace/. ./backup/

# Remove volumes (WARNING: destroys data)
docker compose down -v
```

## Development Workflow

### Starting Development

```bash
# First time setup
docker compose build dev

# Start container
docker compose up dev -d

# View logs
docker compose logs dev -f

# Enter container
docker compose exec dev sh
```

### Hot Reload

Changes to the following trigger immediate reload:

- `src/**/*` - React components, hooks, stores
- `public/**/*` - Static assets
- `apps/**/*` - Dynamic apps

### Debugging

```bash
# Check container status
docker compose ps

# View all logs
docker compose logs dev

# Follow specific service
docker compose logs dev -f --tail 100

# Check API server
curl http://localhost:5173/api/runtime

# Test filesystem
curl 'http://localhost:5173/api/fs?action=readdir&path=/'

# Inspect container
docker compose exec dev sh
> ls -la /app/
> cat /app/index.html | grep IN_DOCKER
```

## Production Deployment

### Building Production Image

```bash
docker compose build prod
```

### Production Configuration

```yaml
# docker-compose.prod.yml
services:
  prod:
    image: fran-desktop:latest
    ports:
      - '80:80'
    restart: unless-stopped
    healthcheck:
      test: ['CMD', 'wget', '-q', '--spider', 'http://localhost/health']
      interval: 30s
      timeout: 3s
      retries: 3
```

### Health Check

```bash
# Check health
curl http://localhost/health
# Response: OK
```

## Security Considerations

### Path Traversal Protection

```typescript
// src/Server/workspace.ts
function sanitizePath(userPath: string): string {
  const absolutePath = resolve(WORKSPACE_PATH, userPath);
  if (!absolutePath.startsWith(WORKSPACE_PATH)) {
    throw new Error('Path traversal detected');
  }
  return absolutePath;
}
```

### Input Validation

All API endpoints validate input:

```typescript
// src/Server/routes/fs.ts
if (method === 'POST') {
  const body = await parseBody(req);
  if (!body.path) {
    return jsonError('Missing "path" in request body', 400);
  }
  if (!body.content && body.content !== '') {
    return jsonError('Missing "content" in request body', 400);
  }
}
```

### No Authentication Required

The API runs without authentication because:

1. Container runs on `localhost` or private network
2. Designed for development environment
3. Filesystem access is scoped to `/app/workspace`

For production with external access, add authentication layer.
