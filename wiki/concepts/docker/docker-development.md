---
title: Docker Development
created: 2025-01-23
updated: 2026-04-24
type: concept
tags: [docker, development]
sources: [raw/../docs/docker/development.md]
---

# Development Workflow

![Docker Development Architecture](../../assets/docker-development-architecture.svg)

Guide for developing fde-desktop in Docker with the unified architecture.

## Architecture

Development uses the **same architecture as production** (nginx + supervisord + gosu), with these additions:

- Vite dev server for HMR
- Source code bind mounted
- Full test dependencies

```
┌─────────────────────────────────────────────────────────────────┐
│                    Development Container                         │
│                    (Runs as 'bun' user via gosu)                │
│                                                                 │
│  Entry: root → fix volumes → gosu bun → supervisord            │
│                                                                 │
│  supervisord                                                    │
│  ├── nginx (port 8080)                                         │
│  │   └── /api/* → proxy to localhost:3001                      │
│  │                                                              │
│  ├── api (port 3001)                                           │
│  │   └── bun run /app/packages/core/src/server/index.ts        │
│  │                                                              │
│  ├── watcher                                                   │
│  │   └── Rebuilds apps when ./apps/* changes                    │
│  │                                                              │
│  └── vite (development only)                                   │
│      └── Vite dev server for HMR                                │
│                                                                 │
│  Bind mounts: ./src, ./public, ./apps, ./docker                 │
│  Named volumes: node_modules, dist, dist-apps, workspace        │
└─────────────────────────────────────────────────────────────────┘
```

## Key Differences from Production

| Aspect       | Development                         | Production                       |
| ------------ | ----------------------------------- | -------------------------------- |
| nginx config | `nginx.dev.conf`                    | `nginx.conf`                     |
| API Server   | `packages/core/src/server/index.ts` | `dist-server/index.js` (bundled) |
| Vite process | Yes                                 | No                               |
| Source code  | Bind mounted                        | Not included                     |
| Storybook    | Not included                        | Included                         |

## Starting Development

### First Time Setup

```bash
# Build development image (with your UID/GID)
UID=$(id -u) GID=$(id -g) docker compose --profile dev build

# Start container
docker compose --profile dev up

# Or use the script
./scripts/docker-dev.sh
```

### Daily Development

```bash
# Start development
docker compose --profile dev up

# View logs
docker compose logs dev -f

# Enter container
docker compose exec dev sh
```

## Hot Reload

### What Triggers Reload

| Path           | Reload Type          |
| -------------- | -------------------- |
| `src/**/*`     | Vite HMR (instant)   |
| `public/**/*`  | Vite HMR (instant)   |
| `apps/**/*`    | Apps watcher rebuild |
| `package.json` | Dependency reinstall |

### Verify Hot Reload

```bash
# 1. Start container
docker compose --profile dev up -d

# 2. Modify a file
echo "// test" >> src/App.tsx

# 3. Check Vite logs
docker compose logs dev --tail 20
# Expected: [vite] hmr update /src/App.tsx
```

## Development Tools

### Accessing the Container

```bash
docker compose exec dev sh
docker compose exec dev env | grep -E "IN_DOCKER|WORKSPACE"
docker compose exec dev ls -la /app/
```

### Debugging API

```bash
curl http://localhost:5173/api/runtime
curl 'http://localhost:5173/api/fs?action=readdir&path=/'
curl -X POST 'http://localhost:5173/api/fs' \
  -H 'Content-Type: application/json' \
  -d '{"path":"test.txt","content":"Hello"}'
```

### Debugging in Browser

```javascript
console.log('In Docker:', window.__FDE_IN_DOCKER__);
console.log('Dev mode:', window.__IS_DEV__);
window.__FDE_API__?.showNotification({ title: 'Test', message: 'Hello', type: 'info' });
```

## Testing

```bash
# Inside container
docker compose exec dev bun run test
docker compose exec dev bun run test:unit packages/core/tests/utils/getRuntime.test.ts
docker compose exec dev bun run test --watch

# Docker E2E
bun run test:docker
bun run test:docker:ui
```

## Working with Apps

```bash
# Create a new app
./docker/create-app.sh my-app "My App"

# Build all apps
bun run apps:build

# Watch for changes
bun run apps:watch
```

## Troubleshooting

```bash
# Container won't start
docker compose logs dev
lsof -i :5173

# Full reset
docker compose down -v
docker compose build --no-cache
docker compose up dev

# Permission denied
docker compose exec -u root dev chown -R bun:bun /app/workspace
```

## Environment Variables

```bash
environment:
  - NODE_ENV=development
  - IN_DOCKER=true
  - VERBOSE=true
  - WORKSPACE_PATH=/app/workspace
```

## Related

- [[docker-overview]] — Image structure
- [[docker-production]] — Production deployment
- [[docker-troubleshooting]] — Common issues
