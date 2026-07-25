---
title: Cloud Deployment Quickstart
created: 2026-07-19
updated: 2026-07-19
type: guide
tags: [deployment, cloud, vercel, railway, fly.io, docker]
sources: [raw/../docker/Dockerfile, raw/../docker-compose.yml]
---

# Cloud Deployment Quickstart

Guide for hosting FDE Desktop on Vercel, Railway, or Fly.io. FDE Desktop ships as
a single Docker image (nginx static frontend + bundled Bun API server, see
[[docker-production]]). All three providers accept that image directly; Vercel can
also host the static frontend alone for browser-only deployments.

## Runtime shapes

| Shape         | Frontend      | API server (Bun) | Persistence               | Best for                       |
| ------------- | ------------- | ---------------- | ------------------------- | ------------------------------ |
| Full Docker   | nginx (8080)  | yes (3001)       | Volume at `/app/workspace` | Multi-user, file persistence |
| Static-only   | CDN (Vercel)  | no               | IndexedDB (browser)       | Quick demos, single-user       |
| Native desktop| bundled       | optional         | Local FS                  | Distributing to end users      |

The Docker image is the only deployment shape that supports the **server-side
filesystem** (REST/WS endpoints documented in [[server-api]]). Static-only and
native use the in-browser `IndexedDBFileSystem` (see [[docker-filesystem]]).

## Option A — Fly.io (recommended for full Docker)

Fly.io is the easiest path because the repo already produces a runnable container
with a `/health` endpoint.

```bash
# Install flyctl: https://fly.io/docs/hands-on/install-flyctl/
flyctl launch --no-deploy
```

When prompted, answer:

- **Dockerfile?** Yes — point to `./docker/Dockerfile` (already exists)
- **Internal port:** `8080` (nginx listens here)
- **Services section:** HTTP on 8080 with a TCP health check to `/health`

The generated `fly.toml` should look like:

```toml
app = "fde-desktop"
primary_region = "iad"

[build]
  dockerfile = "docker/Dockerfile"

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0

[http_service.concurrency]
  type = "requests"
  hard_limit = 250
  soft_limit = 200

[[http_service.checks]]
  interval = "30s"
  timeout = "5s"
  grace_period = "30s"
  method = "GET"
  path = "/health"

[mounts]
  source = "fde_workspace"
  destination = "/app/workspace"
  initial_size = "1gb"
```

Deploy:

```bash
flyctl deploy
flyctl apps open    # prints https://fde-desktop.fly.dev
```

Notes:

- The mounted volume at `/app/workspace` survives restarts — required for file persistence.
- The container runs as a non-root `bun` user; make sure `flyctl volumes` are created with
  matching UID/GID (default 1000/1000 is fine).
- For a multi-arch deployment (amd64 arm64), Fly.io automatically builds for both — no
  extra config required.

## Option B — Railway

Railway runs the same Dockerfile as a single service.

```bash
npm i -g @railway/cli
railway login
railway init          # create a new project, use the repo
railway up            # builds docker/Dockerfile and deploys
```

Configure the service:

- **Builder:** Dockerfile (`docker/Dockerfile`)
- **Port:** `8080` (Railway auto-detects `EXPOSE 8080 3001` — choose 8080 as the public port)
- **Volume:** add a persistent volume mounted at `/app/workspace` (Railway Volumes, ≥1GB)
- **Healthcheck:** `GET /health` on port 8080, 30s grace period

Public URL: `https://<your-service>.up.railway.app` (assign a custom domain in
Railway → Settings → Networking).

## Option C — Vercel (static-only)

Vercel ships the frontend only. Useful for public demo/landing-page deployments where
the server-side filesystem is not required.

```bash
npm i -g vercel
vercel        # one-time link
vercel --prod
```

Suggested `vercel.json` (see [[build]] for the full build script):

```json
{
  "buildCommand": "bun run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Result: a browser-mode FDE Desktop where all filesystem ops hit
IndexedDB and there is no `/api/*` server. Runtime auto-detects this via
[[runtime-flags]] and disables Docker-only features (terminal, code-server,
WebSocket HMR).

If you need the API server too, deploy it as a separate Vercel Serverless
project pointing to `packages/core/src/server/index.ts` and set the
`VITE_FDE_API_URL` of the frontend project to that server. (This is not
recommended for production because the FDE API relies on a long-lived
WebSocket per client, which is incompatible with Vercel's short-lived
lambdas. Prefer Fly.io or Railway.)

## Option D — Any container host (DigitalOcean App Platform, Render, Koyeb)

The Dockerfile is portable. Bring-up checklist:

1. Build & push: `docker build -f docker/Dockerfile -t registry/fde-desktop:latest .`
2. Run with a persistent volume mounted at `/app/workspace`.
3. Expose port `8080` publicly; keep `3001` internal (or never expose it).
4. Configure health check `GET /health` on `8080`.
5. Set resource floor: **512 MB RAM / 0.5 vCPU** is enough for a single-instance
   demo; **1 GB RAM / 1 vCPU** for shared multi-user.

## Environment variables

| Variable             | Default                    | Required?                      |
| -------------------- | -------------------------- | ------------------------------ |
| `NODE_ENV`           | `production`              | Already set in Dockerfile      |
| `IN_DOCKER`          | `true`                    | Already set in Dockerfile      |
| `EXTERNAL_PORT`      | `5173`                    | Override to `8080` behind Fly  |
| `WORKSPACE_PATH`     | `/app/workspace`          | Must match volume mount        |
| `APPS_PATH`          | `/app/apps`               | Optional                       |
| `APPS_DIST`          | `/app/dist-apps`          | Optional                       |

## TLS and custom domains

- **Fly.io:** `flyctl certs add fde.example.com` then add a CNAME to
  `fde-desktop.fly.dev`.
- **Render/Railway:** use the provider's "Custom Domains" panel — TLS is
  issued automatically via Let's Encrypt.
- **Vercel:** automatic on `*.vercel.app`; configure custom domain in the
  dashboard.

## Backups

The only durable state lives on the `/app/workspace` volume. Snapshot it
regularly:

```bash
# Fly.io
flyctl ssh issue --agent
flyctl ssh sftp get --app fde-desktop /app/workspace ./workspace-backup-$(date +%F).tar
# Or, from a console
tar -C /app/workspace -czf - . | flyctl ssh sftp put - ./backup.tgz
```

## Initialization smoke test

After deploy, run:

```bash
curl -fsS https://<host>/health
curl -fsS https://<host>/           # should return 200 with the desktop HTML
curl -fsS https://<host>/api/runtime # {"docker":true,"dev":false,...}
```

If `/api/runtime` 404s, the nginx → API proxy is misconfigured. Confirm
`EXTERNAL_PORT` matches the port nginx listens on (`8080` for Vercel/Fly
public port routing).

## See also

- [[docker-production]] — Internal architecture of the deployed container
- [[docker-quickstart]] — Local Docker bring-up
- [[tauri-deployment]] — Native macOS/Windows/Linux installers (alternative)
- [[environment-variables]] — Full env var reference