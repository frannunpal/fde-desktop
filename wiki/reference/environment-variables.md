---
title: Environment Variables
created: 2026-05-10
updated: 2026-05-13
type: reference
tags: [env, configuration, reference, environment]
---

# Environment Variables

This document lists all environment variables used across the project, where they are defined, and where they should be placed.

> [!QUOTE] Hi! Real Fran here! Spain, like other countries, is blocking the free access to the internet like many other countries, but here, specifically WHEN THERE'S A SOCCER MATCH the fucking internet goes down... ironic, isn't it?

## File Locations

Environment files live in these locations:

| File | Purpose |
|------|---------|
| `.env` | Root env — shared secrets (Mapbox token) |
| `.env.example` | Template for `.env` with documentation |
| `packages/cities/.env` | Cities package — Mapbox token (duplicated for Vite) |

`.env` files are **never committed**. `.env.example` is the template.

## Variable Reference

### Build & CI

| Variable | Where | Used in | Description |
|----------|-------|---------|-------------|
| `NOWIKI` | `.env` or shell | `scripts/build-wiki.ts` | When set to `true`, skips the wiki build entirely. Useful when there's no internet (e.g., during soccer matches ⚽). |
| `WIKI_ENV` | `.env` or shell | `scripts/build-wiki.ts`, `wiki/quartz.config.ts` | Set to `production` to build the wiki with production baseUrl. Defaults to development. |
| `CI` | CI/CD (GitHub Actions) | Multiple config files | Set to `true` in CI environments. Affects retry counts, workers, and production mode detection. |
| `NODE_ENV` | shell | `vite.config.ts`, server code | Set to `development` or `production`. Affects Vite optimizations. |
| `CHROME_PATH` | shell | `scripts/prerender.ts` | Path to Chrome/Chromium executable for prerendering. Only needed if not in default location. |
| `VERBOSE` | shell | `docker/apps-builder.ts` | When set to `true`, enables verbose logging in the apps builder. |
| `HMR_PORT` | shell | `docker/apps-builder.ts` | Port for HMR in custom apps. Default: `3001`. |

### Server

| Variable | Where | Used in | Description |
|----------|-------|---------|-------------|
| `IN_DOCKER` | `.env` or shell | Server code, `vite.config.ts` | Set to `true` when running inside Docker. Changes port from 5173 to 3000. |
| `WORKSPACE_PATH` | `.env` or shell | `packages/core/src/server/*` | Path to the workspace directory inside Docker. Default: `/app/workspace`. |
| `PORT` | `.env` or shell | `packages/core/src/server/index.ts` | Server port. Default: `5173`. |
| `SHELL` | shell (auto) | `packages/core/src/server/*` | Default shell for terminal. Falls back to `/bin/zsh`. |
| `MANIFEST_FILE` | `.env` or shell | Server workspace code | Path to `fs-manifest.json`. Default: `/app/public/fs-manifest.json`. |
| `PUBLIC_PATH` | `.env` or shell | Server workspace code | Path to public directory. Default: `/app/public`. |

### Mapbox

| Variable | Where | Used in | Description |
|----------|-------|---------|-------------|
| `VITE_MAPBOX_TOKEN` | `packages/cities/.env` and root `.env` | `packages/cities/src/Presentation/*` | Mapbox access token for map rendering. **Must** have `VITE_` prefix for Vite client-side access. |
| `MAPBOX_TOKEN` | Root `.env` | Server-side code | Mapbox access token for server-side operations. |

> **Note:** Vite exposes only env vars prefixed with `VITE_` to client code. Server-side code can use any name. The `MAPBOX_TOKEN` is for server use, `VITE_MAPBOX_TOKEN` is for the browser.

### Docker

| Variable | Where | Used in | Description |
|----------|-------|---------|-------------|
| `UID` | `.env` (Docker) | Docker Compose | User ID for container file permissions. Auto-detected: `$(id -u)`. |
| `GID` | `.env` (Docker) | Docker Compose | Group ID for container file permissions. Auto-detected: `$(id -g)`. |
| `COMPOSE_PROFILES` | `.env` (Docker) | Docker Compose | Set to `dev` to use development Docker profile. |
| `NPM_TOKEN` | `.env` | Docker publish scripts | NPM Granular Access Token for package publishing. |
| `APPS_PATH` | `.env` or shell | `docker/apps-builder.ts` | Path to custom apps directory. Default: `apps/` relative to root. |

### Vite (import.meta.env)

These are injected by Vite at build time and available via `import.meta.env.*` in client code:

| Variable | Description |
|----------|-------------|
| `import.meta.env.BASE_URL` | Base URL of the app (configured in `vite.config.ts`). Used for asset resolution. |
| `import.meta.env.DEV` | `true` in development mode. Used for dev-only features (Theatre editor, transient windows). |
| `import.meta.env.PROD` | `true` in production mode. |
| `import.meta.env.MODE` | Current mode string (`'development'` or `'production'`). |

### Playwright / Testing

| Variable | Where | Used in | Description |
|----------|-------|---------|-------------|
| `CI` | CI/CD | `playwright.config.ts`, `packages/*/playwright.config.ts` | Affects retry count (2 on CI, 0 locally) and worker count (1 on CI). |

## Usage Examples

```bash
# Skip wiki build (useful when offline)
NOWIKI=true bun run build:full

# Production wiki build
bun run build:wiki:prod
# Or equivalently:
WIKI_ENV=production bun run build:wiki

# Development server inside Docker
IN_DOCKER=true WORKSPACE_PATH=/app/workspace bun run dev:api
```
