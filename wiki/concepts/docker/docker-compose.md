---
title: Docker Compose
created: 2026-07-06
updated: 2026-07-06
type: concept
tags: [docker, compose, deployment]
sources:
  [
    docker-compose.yml,
    docker-compose.ghcr.yml,
  ]
---

# Docker Compose

Docker Compose configuration for fde-desktop with development and production profiles.

## Profiles

| Profile | Command | Description |
|---------|---------|-------------|
| `dev` | `docker compose --profile dev up` | Development with Vite HMR, bind mounts |
| `prod` | `docker compose --profile prod up` | Production with static files, bundled server |

## Services

### dev

Development service with:
- Vite dev server for HMR
- Source code bind mounted
- Full test dependencies
- API server on port 3001
- Apps watcher for dynamic apps

### prod

Production service with:
- Static files baked into image
- Bundled server (no source code)
- Apps watcher for dynamic apps
- Storybook included

## GHCR Image

For users who want to run without building locally:

```bash
docker compose -f docker-compose.ghcr.yml up
IMAGE_TAG=v0.2.0 docker compose -f docker-compose.ghcr.yml up
```

## Related

- [[docker-architecture]] — Image structure
- [[docker-development]] — Dev setup
- [[docker-production]] — Prod setup
