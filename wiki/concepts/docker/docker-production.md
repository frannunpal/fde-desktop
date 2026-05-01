---
title: Docker Production
created: 2025-01-23
updated: 2026-04-24
type: concept
tags: [docker, production]
sources: [raw/../docs/docker/production.md]
---

# Production Deployment

![Docker Production Architecture](../../assets/docker-production-architecture.svg)

Guide for deploying fde-desktop in production with the unified architecture.

## Architecture

Production uses the **same architecture as development** (nginx + supervisord + gosu), but with:

- Bundled server (not source code)
- Static files baked into image
- No Vite process
- Storybook included

```
┌─────────────────────────────────────────────────────────────────┐
│                    Production Container                          │
│                    (Runs as 'bun' user via gosu)                │
│                                                                 │
│  Entry: root → fix volumes → gosu bun → supervisord            │
│                                                                 │
│  supervisord                                                    │
│  ├── nginx (port 8080)                                         │
│  │   ├── /           → static files (framework)                │
│  │   ├── /storybook/ → Storybook documentation                  │
│  │   ├── /dist-apps/ → Dynamic apps                            │
│  │   └── /api/*     → proxy to localhost:3001                  │
│  │                                                              │
│  ├── api (port 3001)                                           │
│  │   └── bun run /app/dist-server/index.js (bundled)           │
│  │                                                              │
│  └── watcher                                                    │
│      └── Rebuilds user apps when ./apps/* changes               │
│                                                                 │
│  NO source code in container                                    │
└─────────────────────────────────────────────────────────────────┘
```

## Key Differences from Development

| Aspect       | Development                         | Production                       |
| ------------ | ----------------------------------- | -------------------------------- |
| nginx config | `nginx.dev.conf`                    | `nginx.conf`                     |
| API Server   | `packages/core/src/server/index.ts` | `dist-server/index.js` (bundled) |
| Vite process | Yes                                 | No                               |
| Source code  | Bind mounted                        | Not included                     |
| Storybook    | Not included                        | Included                         |

## Quick Start

```bash
# Build production image (with your UID/GID for volume permissions)
UID=$(id -u) GID=$(id -g) docker compose build prod

# Start production
docker compose up prod

# Or use the script
./scripts/docker-prod.sh build
```

Access: http://localhost:5173

## Endpoints

| Endpoint      | Description             |
| ------------- | ----------------------- |
| `/`           | Main application        |
| `/storybook/` | Storybook documentation |
| `/dist-apps/` | Dynamic apps manifest   |
| `/api/*`      | REST API                |
| `/api/pty`    | WebSocket terminal      |
| `/health`     | Health check            |

## Non-Root User with gosu

The container **starts as root** to fix volume ownership, then **drops to bun user**:

```sh
# entrypoint.sh flow:
# 1. Start as root
# 2. chown -R bun:bun /app/workspace /app/dist-apps
# 3. exec gosu bun:bun "$0" "$@"  # Drop privileges
# 4. Run supervisord as bun user
```

Non-root users cannot bind ports below 1024, so nginx listens on **8080** internally, mapped to **5173** externally.

## Volumes

```yaml
volumes:
  - ./apps:/app/apps:ro      # User apps (read-only)
  - dist-apps:/app/dist-apps # Compiled user apps
  - workspace:/app/workspace # User files
```

Source code (`./src`) is NOT mounted — built static files are baked into the image.

### Workspace Persistence

```bash
# Backup
docker run --rm -v fde_workspace:/data -v $(pwd):/backup alpine \
  tar czf /backup/workspace-backup.tar.gz /data

# Restore
docker run --rm -v fde_workspace:/data -v $(pwd):/backup alpine \
  tar xzf /backup/workspace-backup.tar.gz -C /
```

## Environment Variables

```bash
NODE_ENV=production
IN_DOCKER=true
EXTERNAL_PORT=5173
WORKSPACE_PATH=/app/workspace
```

## Logs

```bash
docker compose logs prod
docker compose exec prod cat /var/log/supervisor/supervisord.log
docker compose exec prod cat /var/log/supervisor/api.err.log
docker compose exec prod cat /var/log/supervisor/nginx.err.log
```

## Updates

```bash
git pull
docker compose build --no-cache prod
docker compose up -d --force-recreate
```

## Security

Production image does NOT include source code:

```dockerfile
# Only artifacts are copied to production stage
COPY --from=build /app/dist /usr/share/nginx/html
COPY --from=build /app/dist-server /app/dist-server
COPY --from=build /app/dist-apps /app/dist-apps
# NO src/ directory
```

## Troubleshooting

```bash
# Services not starting
docker compose exec prod supervisorctl status
docker compose exec prod cat /var/log/supervisor/supervisord.log

# Permission denied
docker compose exec -u root prod chown -R bun:bun /app/workspace

# API errors
docker compose exec prod wget -qO- http://localhost:3001/api/runtime
```

## Related

- [[docker-overview]] — Image structure
- [[docker-development]] — Development setup
- [[docker-troubleshooting]] — Common issues
