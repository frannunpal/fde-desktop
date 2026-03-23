#!/bin/sh
set -e

# =============================================
# Colors and logging utilities
# =============================================
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m'

log()   { printf "${GREEN}[Entry]${NC} %s\n" "$1"; }
warn()  { printf "${YELLOW}[Entry] WARN:${NC} %s\n" "$1"; }
error() { printf "${RED}[Entry] ERROR:${NC} %s\n" "$1"; exit 1; }

# =============================================
# Inject Docker runtime flag
# =============================================
# Dev: /app/index.html (source)
# Prod: /usr/share/nginx/html/index.html (built)
if [ "$NODE_ENV" = "production" ]; then
  INDEX_HTML="/usr/share/nginx/html/index.html"
else
  INDEX_HTML="/app/index.html"
fi

if [ -f "$INDEX_HTML" ]; then
  log "Injecting Docker runtime flag..."
  sed -i 's/window.__IN_DOCKER__ = false;/window.__IN_DOCKER__ = true;/' "$INDEX_HTML"
else
  warn "index.html not found at $INDEX_HTML"
fi

# Inject development mode flag
if [ "$NODE_ENV" = "development" ]; then
  log "Injecting development mode flag..."
  if [ -f "$INDEX_HTML" ]; then
    sed -i 's/window.__IS_DEV__ = false;/window.__IS_DEV__ = true;/' "$INDEX_HTML"
  fi
fi

# =============================================
# Development Mode
# =============================================
if [ "$NODE_ENV" = "development" ]; then
  echo "============================================"
  echo "     fran-desktop Dev Container"
  echo "============================================"
  echo ""

  log "Checking dependencies..."

  # Check if node_modules exists from image build
  if [ ! -d "node_modules" ] || [ ! -d "node_modules/react" ]; then
    log "Installing dependencies (first run)..."
    bun install --frozen-lockfile 2>&1 &
  else
    # Check if bun.lock changed (package.json mounted from host)
    if [ -f "bun.lock" ]; then
      log "Checking for dependency updates..."
      bun install --frozen-lockfile 2>&1 &
    fi
  fi

  # Wait for background install if started
  wait

  # =============================================
  # Build framework if needed
  # =============================================
  log "Checking framework build..."

  if [ ! -f "dist/index.html" ]; then
    log "Building framework..."
    bun run build
  else
    log "Framework already built"
  fi

  # =============================================
  # Ensure apps-manifest.json exists
  # =============================================
  log "Checking apps manifest..."

  mkdir -p dist-apps

  if [ ! -f "dist-apps/apps-manifest.json" ]; then
    log "Creating initial apps manifest..."
    TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    echo "{\"version\":\"1.0.0\",\"generated\":\"$TIMESTAMP\",\"apps\":[]}" > dist-apps/apps-manifest.json
  else
    log "Apps manifest exists"
  fi

  # =============================================
  # Seed workspace
  # =============================================
  log "Seeding workspace..."
  export PUBLIC_PATH=/app/public
  export MANIFEST_FILE=/app/public/fs-manifest.json
  seed-workspace.sh || warn "Seed failed, continuing..."

  # =============================================
  # Start apps watcher in background
  # =============================================
  log "Starting apps watcher..."

  if [ -f "docker/apps-builder.ts" ]; then
    bun run docker/apps-builder.ts --watch &
    log "Apps watcher started"
  else
    warn "apps-builder.ts not found, skipping watcher"
  fi

  # =============================================
  # Start servers
  # =============================================
  log "Starting development servers..."
  log "Environment: $NODE_ENV"
  log "Port: 5173 (Frontend)"
  log "Port: 3001 (API)"
  log "Workspace: $WORKSPACE_PATH"
  log ""
  log "============================================"
  log "  Dev Container ready!"
  log "  - Frontend: http://localhost:5173"
  log "  - API: http://localhost:5173/api/*"
  log "  - PTY WebSocket: ws://localhost:5173/api/pty"
  log "  Press Ctrl+C to stop"
  log "============================================"
  echo ""

  # Export environment for server
  export IN_DOCKER=true
  export WORKSPACE_PATH=${WORKSPACE_PATH:-/app/workspace}

  # Start API server in background (port 3001)
  PORT=3001 bun run src/Server/index.ts &
  API_PID=$!

  # Start Vite dev server in foreground (port 5173)
  # Vite will proxy /api/* to localhost:3001
  exec bun run dev --host
fi

# =============================================
# Production Mode
# =============================================
if [ "$NODE_ENV" = "production" ]; then
  # Use localhost for display (container hostname is not useful)
  # EXTERNAL_PORT is the port exposed to the user (from docker-compose)
  HOSTNAME="localhost"
  EXTERNAL_PORT=${EXTERNAL_PORT:-8080}

  echo ""
  echo "${CYAN}============================================${NC}"
  echo "${CYAN}     ${BOLD}fran-desktop Production Server${NC}"
  echo "${CYAN}============================================${NC}"
  echo ""
  echo "  ${GREEN}Environment:${NC}  production"
  echo "  ${GREEN}Hostname:${NC}     ${HOSTNAME}"
  echo "  ${GREEN}Port:${NC}         ${EXTERNAL_PORT}"
  echo ""
  echo "  ${YELLOW}Access the app at:${NC}"
  echo "  ${BOLD}  http://${HOSTNAME}:${EXTERNAL_PORT}${NC}"
  echo ""
  echo "  ${YELLOW}Available endpoints:${NC}"
  echo "    /              - Main application"
  echo "    /storybook/    - Storybook documentation"
  echo "    /dist-apps/    - Dynamic apps manifest"
  echo "    /health        - Health check"
  echo "    /api/*         - API endpoints"
  echo ""
  echo "  ${YELLOW}Developer features:${NC}"
  echo "    - Apps watcher: monitoring ./apps/ for changes"
  echo "    - Terminal PTY: available at /api/pty"
  echo "    - Filesystem: mounted at /app/workspace"
  echo ""
  echo "${CYAN}============================================${NC}"
  echo ""

  # Start supervisord
  exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf
fi