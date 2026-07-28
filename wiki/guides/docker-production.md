---
title: Docker Production Deployment
created: 2026-04-24
updated: 2026-05-13
type: guide
tags: [docker, production, deployment, nginx]
sources: [raw/../docs/docker/production.md]
---

# Docker Production Deployment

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
│  Server: bun build ./packages/core/src/server/index.ts --outdir dist-server │
└─────────────────────────────────────────────────────────────────┘
```

## Key Differences from Development

| Aspect       | Development                    | Production                       |
| ------------ | ------------------------------ | -------------------------------- |
| nginx config | `nginx.dev.conf`               | `nginx.conf`                     |
| API Server   | `packages/core/src/server/index.ts` (source) | `dist-server/index.js` (bundled) |
| Vite process | Yes                            | No                               |
| Source code  | Bind mounted                   | Not included in image            |
| Storybook    | Not included                   | Included                         |
| Config files | Bind mounted (dev only)        | Baked into image                 |

## Non-Root User with gosu

The container **starts as root** to fix volume ownership, then **drops to bun user**:

```sh
# entrypoint.sh flow:
# 1. Start as root
# 2. chown -R bun:bun /app/workspace /app/dist-apps
# 3. exec gosu bun:bun "$0" "$@"  # Drop privileges
# 4. Run supervisord as bun user
```

### Why gosu instead of USER?

Docker named volumes are created as root. We need to:

1. Start as root
2. Fix ownership of volumes
3. Drop to non-root user

Using `USER bun` in Dockerfile would skip step 2, causing permission errors.

### Why Internal Port 8080?

Non-root users cannot bind to ports below 1024. Therefore:

- **Internal port**: 8080 (nginx listens on this)
- **External port**: 5173 (mapped in docker-compose.yml)
- **User sees**: http://localhost:5173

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

## Services

### Nginx (Port 8080)

Serves static files and proxies API requests:

```nginx
# nginx.conf (production)
user bun;  # Runs as non-root

server {
    listen 8080;  # Port > 1024 for non-root

    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3001;
    }
}
```

### API Server (Port 3001)

**Bundled Bun server** (not source code):

```bash
# Built during docker build:
bun build ./packages/core/src/server/index.ts --outdir ./dist-server --target=bun

# Run in production:
bun run /app/dist-server/index.js
```

Provides:

- Filesystem API (`/api/fs/*`)
- Terminal PTY (`/api/pty`)
- Apps manifest (`/api/apps`)

### Apps Watcher

Monitors `./apps/` directory for changes using **chokidar**:

```bash
# Started by supervisord
bun run /app/docker/apps-builder.ts --watch
```

## Environment Variables

```bash
NODE_ENV=production
IN_DOCKER=true
EXTERNAL_PORT=5173      # Port shown to user
WORKSPACE_PATH=/app/workspace
APPS_PATH=/app/apps
APPS_DIST=/app/dist-apps
```

## User Permissions

Production runs as the `bun` user via gosu:

```dockerfile
# Dockerfile - no USER instruction (gosu handles this)
# entrypoint.sh starts as root, fixes ownership, then drops to bun
```

```bash
# Build with your UID/GID
UID=$(id -u) GID=$(id -g) docker compose build prod

# Or use defaults (UID=1000, GID=1000)
docker compose build prod
```

## Volumes

```yaml
volumes:
  # Bind mount for user apps (read-only)
  - ./apps:/app/apps:ro

  # Named volumes for persistence
  - dist-apps:/app/dist-apps # Compiled user apps
  - workspace:/app/workspace # User files
```

**Note**: Source code (`./src`) is NOT mounted. The built static files and bundled server are copied into the image.

### Workspace Persistence

User files are stored in named Docker volumes:

```bash
# List files
docker compose exec prod ls -la /app/workspace

# Backup workspace
docker run --rm -v fde_workspace:/data -v $(pwd):/backup alpine \
  tar czf /backup/workspace-backup.tar.gz /data

# Restore workspace
docker run --rm -v fde_workspace:/data -v $(pwd):/backup alpine \
  tar xzf /backup/workspace-backup.tar.gz -C /
```

## Health Checks

```bash
# Container health check (using wget)
curl http://localhost:5173/health

# Docker health status
docker compose ps
```

## Logs

```bash
# All logs
docker compose logs prod

# Supervisord logs
docker compose exec prod cat /var/log/supervisor/supervisord.log

# Individual services
docker compose exec prod cat /var/log/supervisor/nginx.err.log
docker compose exec prod cat /var/log/supervisor/api.err.log
docker compose exec prod cat /var/log/supervisor/watcher.err.log
```

## Multi-arch builds (amd64 + arm64)

FDE Desktop's production image supports both **linux/amd64** and **linux/arm64**
so the same image runs on Intel/AMD servers, Apple Silicon Macs, and ARM cloud
instances (AWS Graviton, Ampere, RPi 4/5) without Rosetta or per-arch tags.

### Quick local multi-arch build & push

```bash
# One-time: enable buildx + QEMU for cross-arch emulation
docker run --rm --privileged multiarch/qemu-user-static --reset -p yes
docker buildx create --name fde-builder --use --platform linux/amd64,linux/arm64

# Build and push both architectures to a registry in one pass
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -f docker/Dockerfile \
  -t ghcr.io/<owner>/fde-desktop:latest \
  --push .
```

Docker auto-selects the matching architecture when you `docker pull` on either
platform — no manifest surgery required.

### Using the published multi-arch image

Pre-built multi-arch images are published to `ghcr.io/frannunpal/fde-desktop` by
the `release.yml` GitHub Actions workflow on every release tag:

```bash
# docker pull picks amd64 or arm64 automatically based on the host
docker pull ghcr.io/frannunpal/fde-desktop:latest

# Mac Apple Silicon can run the arm64 image natively via Podman (no Rosetta)
podman pull ghcr.io/frannunpal/fde-desktop:latest
podman-compose -f docker-compose.ghcr.yml up
```

### Manual publish helper

The repo ships `scripts/docker-publish.sh`, which wraps the buildx invocation
above with version tagging:

```bash
./scripts/docker-publish.sh v0.5.5   # builds + pushes amd64 and arm64
```

### Release CI

The full release pipeline (QEMU setup, buildx, GHA cache, GHCR push with version
+ `latest` tags) is documented in [[docker-publishing]] — point release
automation there instead of duplicating the matrix here.

### Architecture-specific notes

| Host                   | Behavior                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| Intel/AMD Linux        | Uses `linux/amd64` slice natively.                                                         |
| Apple Silicon Mac      | Docker Desktop runs arm64 image natively (no Rosetta). Podman preferred for `docker-compose.ghcr.yml`. |
| AWS Graviton / Ampere  | Uses `linux/arm64` slice natively — full perf, no emulation.                               |
| ARM SBC (RPi 4/5)      | Use the arm64 image. The bundled Bun server and nginx both ship arm64 binaries.            |

### See also

- [[docker-publishing]] — Full multi-arch release CI (QEMU + buildx + GHCR)
- [[docker-quickstart]] — Pulling the prebuilt `ghcr.io` image as a user
- [[cloud-deployment]] — Multi-arch behavior on Fly.io (auto) and Railway

## Scaling

For high availability, run multiple instances behind a load balancer:

```yaml
# docker-compose.prod.yml
services:
  prod:
    deploy:
      replicas: 3
    # ...

  loadbalancer:
    image: nginx:alpine
    ports:
      - '80:80'
    volumes:
      - ./nginx-lb.conf:/etc/nginx/nginx.conf
```

## Updates

```bash
# Pull latest changes
git pull

# Rebuild with latest code
docker compose build --no-cache prod

# Recreate containers
docker compose up -d --force-recreate
```

## Monitoring

```bash
# Resource usage
docker stats fde-desktop-prod-1

# Container processes
docker compose exec prod ps aux

# Supervisord status
docker compose exec prod supervisorctl status
```

## Security

### Privilege Management

The container uses gosu for proper privilege management:

```dockerfile
# Dockerfile
RUN apt-get update && apt-get install -y gosu

# Configs are owned by root (immutable)
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/supervisord.conf /etc/supervisor/supervisord.conf
```

```sh
# entrypoint.sh
# 1. Running as root
# 2. Fix volume ownership: chown -R bun:bun /app/workspace
# 3. Drop privileges: exec gosu bun:bun "$0" "$@"
# 4. Now running as bun user
```

### No Source Code in Production

Production image does NOT include source code:

```dockerfile
# Build stage - compiles everything
RUN bun run build
RUN bun build ./packages/core/src/server/index.ts --outdir ./dist-server --target=bun

# Production stage - copies only artifacts
COPY --from=build /app/dist /usr/share/nginx/html
COPY --from=build /app/dist-server /app/dist-server
COPY --from=build /app/dist-apps /app/dist-apps
# NO src/ directory!
```

This reduces attack surface and image size.

### HTTPS (Recommended)

Add a reverse proxy for SSL termination:

```yaml
# docker-compose.prod.yml
services:
  prod:
    # ... existing config

  nginx-proxy:
    image: nginx:alpine
    ports:
      - '443:443'
    volumes:
      - ./nginx-ssl.conf:/etc/nginx/nginx.conf
      - ./certs:/etc/nginx/certs
```

## Troubleshooting

### Services Not Starting

```bash
# Check supervisord logs
docker compose exec prod cat /var/log/supervisor/supervisord.log

# Check individual services
docker compose exec prod supervisorctl status

# Restart a service
docker compose exec prod supervisorctl restart api
```

### Nginx Errors

```bash
# Check nginx logs
docker compose exec prod cat /var/log/nginx/error.log

# Test nginx config
docker compose exec prod nginx -t

# Reload nginx
docker compose exec prod nginx -s reload
```

### Permission Denied Errors

If you see permission errors with workspace files:

```bash
# Fix workspace permissions (run as root temporarily)
docker compose exec -u root prod chown -R bun:bun /app/workspace

# Or rebuild with your UID/GID
UID=$(id -u) GID=$(id -g) docker compose build prod --no-cache
docker compose up prod
```

### API Server Errors

```bash
# Check API logs
docker compose exec prod cat /var/log/supervisor/api.err.log

# Test API directly (inside container, port 3001)
docker compose exec prod wget -qO- http://localhost:3001/api/runtime
```

### Apps Watcher Issues

```bash
# Check watcher logs
docker compose exec prod cat /var/log/supervisor/watcher.err.log

# Restart watcher
docker compose exec prod supervisorctl restart watcher

# Manually rebuild apps
docker compose exec prod bun run /app/docker/apps-builder.ts --clean
```

## Next Steps

- [[docker-publishing]] — Multi-arch release CI (QEMU + buildx + GHCR)
- [[docker-quickstart]] — Pulling the prebuilt `ghcr.io` image
- [[docker-apps-development]] — Developing custom apps
- [[docker-troubleshooting]] — Troubleshooting guide