---
title: Bun Server
created: 2025-01-23
updated: 2026-05-13
type: entity
tags: [server, bun]
sources: []
---

# Bun Server

HTTP and WebSocket server built with Bun.

## Features

- Serves static files
- WebSocket PTY endpoint
- File system REST API
- HMR in development

## Endpoints

| Path | Purpose |
|------|---------|
| `/` | Static files |
| `/pty` | Terminal WebSocket |
| `/fs/*` | File system API |
| `/hmr` | Hot reload |

## Related

- [[pty-websocket]] — Terminal support
- [[docker-filesystem]] — File API
