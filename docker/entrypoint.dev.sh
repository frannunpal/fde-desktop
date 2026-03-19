#!/bin/sh
set -e

echo "============================================"
echo "     fran-desktop Dev Container"
echo "============================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() {
  printf "${GREEN}[Dev]${NC} %s\n" "$1"
}

warn() {
  printf "${YELLOW}[Dev] WARN:${NC} %s\n" "$1"
}

error() {
  printf "${RED}[Dev] ERROR:${NC} %s\n" "$1"
  exit 1
}

# ============================================
# Step 1: Check dependencies
# ============================================
log "Injecting Docker runtime flag..."
sed -i 's/window.__IN_DOCKER__ = false;/window.__IN_DOCKER__ = true;/' index.html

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

# ============================================
# Step 2: Build framework
# ============================================
log "Checking framework build..."

if [ ! -f "dist/index.html" ]; then
  log "Building framework..."
  bun run build
else
  log "Framework already built"
fi

# ============================================
# Step 3: Ensure apps-manifest.json exists
# ============================================
log "Checking apps manifest..."

mkdir -p dist-apps

if [ ! -f "dist-apps/apps-manifest.json" ]; then
  log "Creating initial apps manifest..."
  TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  echo "{\"version\":\"1.0.0\",\"generated\":\"$TIMESTAMP\",\"apps\":[]}" > dist-apps/apps-manifest.json
else
  log "Apps manifest exists"
fi

# ============================================
# Step 4: Seed workspace
# ============================================
log "Seeding workspace..."
export PUBLIC_PATH=/app/public
export MANIFEST_FILE=/app/public/fs-manifest.json
seed-workspace.sh || warn "Seed failed, continuing..."

# ============================================
# Step 5: Start apps watcher in background
# ============================================
log "Starting apps watcher..."

if [ -f "docker/apps-builder.ts" ]; then
  bun run docker/apps-builder.ts --watch &
  log "Apps watcher started"
else
  warn "apps-builder.ts not found, skipping watcher"
fi

# ============================================
# Step 6: Start servers
# ============================================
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