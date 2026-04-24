---
title: Docker Overview
created: 2025-01-23
updated: 2025-01-23
type: concept
tags: [docker, deployment]
sources: []
---

# Docker Overview

Multi-stage Dockerfile setup for FDE Desktop with supervisord process management.

## Dockerfile Stages

1. **Builder** — Compiles TypeScript
2. **Production** — Minimal runtime image
3. **Development** — Full dev environment

## supervisord

Manages multiple processes:
- Bun HTTP server
- WebSocket PTY server
- File watcher for HMR

## gosu

Drops privileges to non-root user for security.

## Related

- [[docker-development]] — Dev setup
- [[docker-production]] — Prod setup
