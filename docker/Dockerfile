# ============================================
# Stage 1: Dependencies - Full (for development with tests)
# ============================================
# Installs ALL dependencies
# Used by: development stage
FROM oven/bun:1.3 AS deps

WORKDIR /app
COPY package.json bun.lock ./

# Copy ONLY package.json files first so bun install can cache on dependency
# declarations alone — changes to package source code won't bust this layer
COPY packages/*/package.json ./packages/

# Skip puppeteer browser download - not needed in Docker (uses Playwright's Chrome for prerender)
ENV PUPPETEER_SKIP_DOWNLOAD=true
# Allow lockfile changes for cross-platform compatibility (local vs Docker)
ENV CI=false

RUN echo ">>> [deps] Installing all dependencies..." && \
    bun install

# Now copy the actual package source code (won't invalidate bun install cache above)
COPY packages ./packages

# ============================================
# Stage 2: Runtime Base (shared by development and production)
# ============================================
# Common runtime dependencies and configuration
# Used by: development, production stages
FROM oven/bun:1.3-slim AS runtime-base

WORKDIR /app

# Install runtime packages (apt), cached separately from code-server
# --mount=type=cache keeps .deb downloads across builds so slow internet doesn't
# force re-downloading all packages when the layer is invalidated
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends \
    nginx \
    supervisor \
    wget \
    curl \
    ca-certificates \
    gosu \
    jq \
    zsh \
    nano \
    tmux \
    htop \
    mc && \
    rm -rf /var/lib/apt/lists/* && \
    # Pre-initialize zsh for bun user to avoid interactive zsh-newuser-install on first terminal open
    mkdir -p /home/bun && \
    touch /home/bun/.zshrc /home/bun/.zshenv && \
    chown -R bun:bun /home/bun

# Install code-server from tarball (separate layer with cache for ~100MB tarball)
# The cache mount keeps the downloaded tarball across builds
RUN --mount=type=cache,target=/tmp/code-server-cache,sharing=locked \
    ARCH=$(dpkg --print-architecture) && \
    CODE_SERVER_VERSION="4.112.0" && \
    CACHE_FILE="/tmp/code-server-cache/code-server-${CODE_SERVER_VERSION}-linux-${ARCH}.tar.gz" && \
    if [ ! -f "$CACHE_FILE" ]; then \
        echo ">>> [code-server] Downloading code-server ${CODE_SERVER_VERSION} for ${ARCH}..." && \
        curl -fsSL "https://github.com/coder/code-server/releases/download/v${CODE_SERVER_VERSION}/code-server-${CODE_SERVER_VERSION}-linux-${ARCH}.tar.gz" \
        -o "$CACHE_FILE"; \
    else \
        echo ">>> [code-server] Using cached tarball"; \
    fi && \
    tar -xzf "$CACHE_FILE" -C /usr/local --strip-components=1 && \
    # Remove js-debug extensions to reduce image size (~50MB saved)
    rm -rf /usr/lib/code-server/lib/vscode/extensions/ms-vscode.js-debug*

# ============================================
# Stage 3: Development - Dev Container
# ============================================
# Full dependencies for local development with tests
# Runs nginx + supervisord + api + watcher + vite
FROM runtime-base AS development

# UID/GID configurable for matching host user permissions on bind mounts
ARG USER_ID=1000
ARG GROUP_ID=1000

WORKDIR /app

# Copy pre-built node_modules from deps stage (all dependencies)
COPY --from=deps /app/node_modules ./node_modules
COPY package.json bun.lock ./
COPY . .

# Copy immutable config files INTO image
COPY docker/nginx.dev.conf /etc/nginx/nginx.conf
COPY docker/supervisord.dev.conf /etc/supervisor/supervisord.conf
COPY docker/entrypoint.sh /entrypoint.sh
COPY docker/seed-workspace.sh /usr/local/bin/seed-workspace.sh
COPY docker/create-app.sh /usr/local/bin/create-app.sh

# Adjust bun user UID/GID if different from default (1000)
RUN if [ "$USER_ID" != "1000" ] || [ "$GROUP_ID" != "1000" ]; then \
        groupmod -g ${GROUP_ID} bun && \
        usermod -u ${USER_ID} -g ${GROUP_ID} bun; \
    fi

# Create directories with correct ownership for bun user
RUN mkdir -p /app/dist /app/dist-apps /app/workspace \
    /var/log/supervisor /var/log/nginx \
    /tmp/nginx_client_body /tmp/nginx_proxy /tmp/nginx_fastcgi \
    /var/lib/nginx/body /var/lib/nginx/proxy && \
    chown -R bun:bun /app \
                    /var/log/supervisor \
                    /var/log/nginx \
                    /tmp/nginx_* \
                    /var/lib/nginx && \
    chmod +x /entrypoint.sh /usr/local/bin/seed-workspace.sh /usr/local/bin/create-app.sh

# Install chokidar for apps watcher (needed for hot reload)
RUN bun add chokidar

# Container starts as root, drops to bun in entrypoint
EXPOSE 5173 3001

ENV NODE_ENV=development
ENV APPS_PATH=/app/apps
ENV APPS_DIST=/app/dist-apps
ENV WORKSPACE_PATH=/app/workspace
ENV TURBO_TELEMETRY_DISABLED=1
ENV DO_NOT_TRACK=1

CMD ["/entrypoint.sh"]

# ============================================
# Stage 4: Builder - Apps only (dynamic apps)
# ============================================
# Only needs vite for building apps, no tests/electron
FROM oven/bun:1.3-slim AS builder

WORKDIR /app

COPY package.json ./
COPY apps apps
COPY docker/apps-builder.ts docker/

RUN bun add vite --no-save

ENV APPS_PATH=/app/apps
ENV APPS_DIST=/app/dist-apps

# Run apps-builder.ts when container starts
CMD ["bun", "run", "/app/docker/apps-builder.ts"]

# ============================================
# Stage 5: Build for Production
# ============================================
# Builds framework with Vite and Storybook, no tests/electron
FROM oven/bun:1.3 AS build

WORKDIR /app

# Copy all deps (needed for tsc, vite, storybook, apps-builder)
COPY --from=deps /app/node_modules ./node_modules
COPY package.json bun.lock ./

# Copy source files
# NOTE: public/wiki/ is expected to exist. In CI, it's downloaded as artifact.
# For local builds, run 'bun run build:wiki' before docker build.
COPY src src
COPY public public
COPY apps apps
COPY packages packages
COPY scripts/prerender.ts scripts/prerender.ts
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.docker.json tsconfig.node.json tsconfig.server.json tsconfig.playwright.json ./
COPY docker/apps-builder.ts docker/
COPY .storybook .storybook

# Reinstall to ensure workspace dependencies are correctly linked
RUN bun install

RUN echo ">>> [build] Building framework..." && \
    bunx tsc -p tsconfig.docker.json && \
    bunx vite build

RUN echo ">>> [build] Building Storybook..." && \
    bun run build-storybook

RUN echo ">>> [build] Building apps..." && \
    VERBOSE=true bun run docker/apps-builder.ts

# Build server bundle (JavaScript, not source code)
# This allows production to run without exposing packages/core/src/server/
RUN echo ">>> [build] Bundling server..." && \
    bun build ./packages/core/src/server/index.ts --outdir ./dist-server --target=bun

# ============================================
# Stage 6: Production - Hybrid (Supervisord)
# ============================================
# Runs nginx (static files) + API server (Bun) + apps watcher
# Allows users to develop their own apps in production
# Same architecture as development for full parity
FROM runtime-base AS production

# ARGs as late as possible to avoid invalidating cached layers above
ARG USER_ID=1000
ARG GROUP_ID=1000

WORKDIR /app

# Copy compiled framework from build stage
COPY --from=build --chown=bun:bun /app/dist/ /usr/share/nginx/html/
COPY --from=build --chown=bun:bun /app/storybook-static/ /usr/share/nginx/html/storybook/
COPY --from=build --chown=bun:bun /app/dist-apps/ /usr/share/nginx/html/dist-apps/

# Ensure nginx directory is writable by bun user
RUN chown -R bun:bun /usr/share/nginx/html

# Install only the deps needed by the apps watcher at runtime (~17MB vs ~400MB)
# bun-pty is required by the API server (native .so library for PTY support)
RUN bun add vite chokidar bun-pty --no-save

# Pre-warm bun's create-vite cache as the bun user (uid 1000) so concurrent
# `bun create vite` calls at runtime don't race to download create-vite@latest
# and corrupt the shared /tmp/bunx-1000-create-vite@latest/ cache.
RUN mkdir -p /tmp/vite-prewarm && \
    chown bun:bun /tmp/vite-prewarm && \
    cd /tmp/vite-prewarm && \
    gosu bun bun create vite prewarm-app --template vanilla-ts 2>&1 | head -10 || true && \
    rm -rf /tmp/vite-prewarm

# Copy server bundle (compiled JavaScript, not source)
# This prevents exposing packages/core/src/server in production
COPY --from=build --chown=bun:bun /app/dist-server/ /app/dist-server/

# Copy apps source for apps watcher (user-developed apps)
COPY --chown=bun:bun apps /app/apps
COPY --chown=bun:bun docker/apps-builder.ts /app/docker/

# Copy immutable config files INTO image
COPY docker/nginx.prod.conf /etc/nginx/nginx.conf
COPY docker/supervisord.prod.conf /etc/supervisor/supervisord.conf
COPY docker/entrypoint.sh /entrypoint.sh
COPY docker/seed-workspace.sh /usr/local/bin/seed-workspace.sh
COPY docker/create-app.sh /usr/local/bin/create-app.sh

# Adjust bun user UID/GID if different from default (1000)
RUN if [ "$USER_ID" != "1000" ] || [ "$GROUP_ID" != "1000" ]; then \
        groupmod -g ${GROUP_ID} bun && \
        usermod -u ${USER_ID} -g ${GROUP_ID} bun; \
    fi

# Create directories with correct ownership for bun user
RUN mkdir -p /app/workspace \
    /var/log/supervisor /var/log/nginx \
    /tmp/nginx_client_body /tmp/nginx_proxy /tmp/nginx_fastcgi \
    /var/lib/nginx/body /var/lib/nginx/proxy && \
    chown -R bun:bun /app \
                    /var/log/supervisor \
                    /var/log/nginx \
                    /tmp/nginx_* \
                    /var/lib/nginx && \
    chmod +x /entrypoint.sh /usr/local/bin/seed-workspace.sh /usr/local/bin/create-app.sh

# Seed workspace during build (manifest is in nginx html directory)
# Note: do NOT remove seed-workspace.sh — entrypoint.sh calls it at runtime too
RUN PUBLIC_PATH=/usr/share/nginx/html \
    MANIFEST_FILE=/usr/share/nginx/html/fs-manifest.json \
    WORKSPACE_PATH=/app/workspace \
    /usr/local/bin/seed-workspace.sh

# Create health check file
RUN echo "OK" > /usr/share/nginx/html/health && \
    chown bun:bun /usr/share/nginx/html/health

# Container starts as root, drops to bun in entrypoint
EXPOSE 8080 3001

ENV NODE_ENV=production
ENV IN_DOCKER=true
ENV WORKSPACE_PATH=/app/workspace
ENV APPS_PATH=/app/apps
ENV APPS_DIST=/app/dist-apps

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget -q --spider http://localhost:8080/health || exit 1

# OCI Labels for GitHub Container Registry
LABEL org.opencontainers.image.source=https://github.com/frannunpal/fde-desktop
LABEL org.opencontainers.image.description="FDE Desktop Environment - A web-based desktop environment"
LABEL org.opencontainers.image.licenses=MIT

CMD ["/entrypoint.sh"]
