#!/bin/sh
set -e

# =============================================
# Colors and logging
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
# Environment detection
# =============================================
NODE_ENV="${NODE_ENV:-development}"
IS_PRODUCTION="false"
if [ "$NODE_ENV" = "production" ]; then
  IS_PRODUCTION="true"
  INDEX_HTML="/usr/share/nginx/html/index.html"
  PORT="${EXTERNAL_PORT:-8080}"
  STATIC_ROOT="/usr/share/nginx/html"
else
  INDEX_HTML="/app/index.html"
  PORT="5173"
  STATIC_ROOT="/app/dist"
fi

# =============================================
# Helper functions
# =============================================
check_directory() {
  dir="$1"
  if [ ! -d "$dir" ]; then
    warn "Directory missing: $dir, creating..."
    mkdir -p "$dir"
  fi
}

# =============================================
# Inject runtime flags (as root)
# =============================================
log "Injecting Docker runtime flag..."
if [ -f "$INDEX_HTML" ]; then
  sed -i 's/window.__FDE_IN_DOCKER__ = false;/window.__FDE_IN_DOCKER__ = true;/' "$INDEX_HTML"
else
  warn "index.html not found at $INDEX_HTML"
fi

if [ "$IS_PRODUCTION" = "false" ]; then
  log "Injecting development mode flag..."
  if [ -f "$INDEX_HTML" ]; then
    sed -i 's/window.__IS_DEV__ = false;/window.__IS_DEV__ = true;/' "$INDEX_HTML"
  fi
fi

# =============================================
# Fix volume ownership (as root)
# Docker creates named volumes as root, so we need to chown them
# =============================================
log "Fixing volume ownership..."

if [ "$IS_PRODUCTION" = "true" ]; then
  VOLUME_DIRS="/app/dist-apps /app/workspace /app/apps"
else
  VOLUME_DIRS="/app/dist /app/dist-apps /app/node_modules /app/workspace /app/apps"
fi

for dir in $VOLUME_DIRS; do
  if [ -d "$dir" ]; then
    chown -R bun:bun "$dir" 2>/dev/null || warn "Cannot chown $dir"
    log "  ✓ $dir"
  fi
done

# =============================================
# Health checks
# =============================================
log "Running health checks..."
check_directory "/app/workspace"

# Log apps status
if [ -d "/app/apps" ]; then
  APP_COUNT=$(find /app/apps -mindepth 1 -maxdepth 1 -type d 2>/dev/null | wc -l)
  log "Apps directory ready: $APP_COUNT app(s) found"
else
  warn "Apps directory not found"
fi

if [ "$IS_PRODUCTION" = "false" ]; then
  check_directory "/app/dist"
  check_directory "/app/dist-apps"
fi

# =============================================
# Drop privileges
# All subsequent commands run as bun, not root
# =============================================
if [ "$(id -u)" = "0" ]; then
  log "Dropping privileges to bun user..."
  exec gosu bun:bun "$0" "$@"
fi

log "Running as: $(id -un) (UID: $(id -u))"

# =============================================
# Common exports
# =============================================
export IN_DOCKER=true
export WORKSPACE_PATH=${WORKSPACE_PATH:-/app/workspace}

# =============================================
# Development-only tasks
# =============================================
if [ "$IS_PRODUCTION" = "false" ]; then
  # Check dependencies
  log "Checking dependencies..."
  if [ ! -d "node_modules" ] || [ ! -d "node_modules/react" ]; then
    log "Installing dependencies..."
    bun install --frozen-lockfile 2>&1 &
    wait
  else
    if [ -f "bun.lock" ]; then
      log "Checking for dependency updates..."
      bun install --frozen-lockfile 2>&1 &
      wait
    fi
  fi

  # Build framework if needed
  log "Checking framework build..."
  if [ ! -f "dist/index.html" ]; then
    log "Building framework..."
    bun run build
  else
    log "Framework already built"
  fi
fi

# =============================================
# Common startup tasks
# =============================================
log "Seeding workspace..."
if [ "$IS_PRODUCTION" = "true" ]; then
  export PUBLIC_PATH=/usr/share/nginx/html
  export MANIFEST_FILE=/usr/share/nginx/html/fs-manifest.json
else
  export PUBLIC_PATH=/app/public
  export MANIFEST_FILE=/app/public/fs-manifest.json
fi
seed-workspace.sh || warn "Seed failed, continuing..."

# Log workspace status
if [ -d "/app/workspace" ]; then
  WORKSPACE_ITEMS=$(find /app/workspace -mindepth 1 -maxdepth 1 2>/dev/null | wc -l)
  log "Workspace ready: $WORKSPACE_ITEMS item(s)"
else
  warn "Workspace directory not found"
fi

log "Checking apps manifest..."
mkdir -p /app/dist-apps
if [ ! -f "/app/dist-apps/apps-manifest.json" ]; then
  TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  echo "{\"version\":\"1.0.0\",\"generated\":\"$TIMESTAMP\",\"apps\":[]}" > /app/dist-apps/apps-manifest.json
fi

# =============================================
# Install app dependencies (for code-server / first run)
# =============================================
log "Checking app dependencies..."
for app_dir in /app/apps/*/; do
  if [ -f "${app_dir}package.json" ] && [ ! -d "${app_dir}node_modules" ]; then
    log "  Installing deps for $(basename "$app_dir")..."
    (cd "$app_dir" && bun install --silent) || warn "Failed to install deps for $(basename "$app_dir")"
  fi
done

# =============================================
# Banner
# =============================================
MODE=$( [ "$IS_PRODUCTION" = "true" ] && echo "Production" || echo "Development" )

echo ""
echo "${CYAN}╔════════════════════════════════════════${NC}"
echo "${CYAN}║${NC}  ${BOLD}fran-desktop${NC} - ${GREEN}${MODE}${NC}"
echo "${CYAN}╚════════════════════════════════════════${NC}"
echo ""
echo "  ${YELLOW}Environment:${NC}  $NODE_ENV"
echo "  ${YELLOW}Workspace:${NC}    $WORKSPACE_PATH"
echo "  ${YELLOW}Port:${NC}         $PORT"
echo ""
echo "  ${YELLOW}Endpoints:${NC}"
echo "    /              - Main application"
echo "    /api/fs        - File system operations"
echo "    /api/runtime   - Runtime information"
echo "    /api/pty       - PTY WebSocket (terminal)"
echo "    /api/hmr       - HMR WebSocket (hot reload)"
echo "    /dist-apps/    - Dynamic applications"
echo "    /health        - Health check"
if [ "$IS_PRODUCTION" = "true" ]; then
  echo "    /storybook/    - Storybook documentation"
fi
echo ""
echo "  ${GREEN}============================================${NC}"
echo "  ${GREEN}  Ready!${NC}"
echo "  ${GREEN}  - Frontend: http://localhost:$PORT${NC}"
echo "  ${GREEN}  - API: http://localhost:$PORT/api/*${NC}"
echo "  ${GREEN}  - PTY WebSocket: ws://localhost:$PORT/api/pty${NC}"
echo "  ${GREEN}  - HMR WebSocket: ws://localhost:$PORT/api/hmr${NC}"
echo "  ${GREEN}  Press Ctrl+C to stop${NC}"
echo "  ${GREEN}============================================${NC}"
echo ""

# =============================================
# Start supervisord
# =============================================
log "Starting supervisord..."
exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf