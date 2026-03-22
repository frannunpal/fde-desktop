# Production Deployment

Guide for deploying fran-desktop in production with the hybrid architecture.

## Architecture

Production uses a **hybrid architecture** with supervisord to run multiple services:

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
└─────────────────────────────────────────────────────────────────┘
```

## Non-Root User

The container runs as the `bun` user (UID 1000 by default), not as root. This improves security and allows proper file permissions for volumes.

### Why Internal Port 8080?

Non-root users cannot bind to ports below 1024. Therefore:

- **Internal port**: 8080 (nginx listens on this)
- **External port**: 5173 (mapped in docker-compose.yml)
- **User sees**: http://localhost:5173

## Quick Start

```bash
# Build production image
docker compose build

# Start production (default profile)
docker compose up -d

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
# Runs as 'bun' user (non-root)
user bun;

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

Bun server providing:

- Filesystem API (`/api/fs/*`)
- Terminal PTY (`/api/pty`)
- Apps manifest (`/api/apps`)

### Apps Watcher

Monitors `./apps/` directory for changes using **chokidar** (efficient file watching):

```bash
# Automatically started by supervisord
# Uses chokidar for efficient file watching (no polling)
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

Production runs as the `bun` user. To match your host UID/GID for proper volume permissions:

```bash
# Use your UID/GID (recommended)
UID=$(id -u) GID=$(id -g) docker compose build prod
docker compose up prod

# Or use defaults (UID=1000, GID=1000)
docker compose build prod
docker compose up prod
```

## Volumes

```yaml
volumes:
  - ./apps:/app/apps:ro # Read-only apps source
  - workspace:/app/workspace # User files persistence
```

### Workspace Persistence

User files are stored in a named Docker volume:

```bash
# List files
docker compose exec prod ls -la /app/workspace

# Backup workspace
docker run --rm -v fran-desktop_workspace:/data -v $(pwd):/backup alpine \
  tar czf /backup/workspace-backup.tar.gz /data

# Restore workspace
docker run --rm -v fran-desktop_workspace:/data -v $(pwd):/backup alpine \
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
docker stats fran-desktop-prod-1

# Container processes
docker compose exec prod ps aux

# Supervisord status
docker compose exec prod supervisorctl status
```

## Security

### Non-Root User

The container runs as `bun` user (UID 1000 by default):

```dockerfile
# In Dockerfile
USER bun

# Nginx runs as bun
user bun;

# Health check uses port 8080 (non-privileged)
HEALTHCHECK CMD wget -q --spider http://localhost:8080/health
```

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

### Rate Limiting

Add to nginx configuration:

```nginx
# Rate limit API
location /api/ {
    limit_req zone=api burst=10 nodelay;
    proxy_pass http://api_server;
}

# Define zone
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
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

- [Apps development](./apps-development.md)
- [Troubleshooting](./troubleshooting.md)
