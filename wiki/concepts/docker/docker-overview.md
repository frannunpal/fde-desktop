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

1. **deps** — Full dependencies (tauri, playwright, testing)
2. **deps-minimal** — Filtered dependencies (no tauri, playwright, tests)
3. **development** — Dev environment with nginx + supervisord + gosu + Vite
4. **builder** — Builds dynamic apps only
5. **build** — Compiles framework (Vite + TypeScript), Storybook, server bundle
6. **production** — Minimal runtime image with nginx + supervisord + gosu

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
