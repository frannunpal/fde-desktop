#!/bin/sh
# create-app.sh - Create a new Fran Desktop React app
# Usage: ./create-app.sh <app-id> [app-name]

set -e

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log() { printf "${GREEN}[create-app]${NC} %s\n" "$1"; }
info() { printf "${CYAN}[create-app]${NC} %s\n" "$1"; }
warn() { printf "${YELLOW}[create-app] WARN:${NC} %s\n" "$1"; }
error() { printf "${RED}[create-app] ERROR:${NC} %s\n" "$1"; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APPS_DIR="${APPS_PATH:-$(dirname "$SCRIPT_DIR")/apps}"

APP_ID="${1:-}"
APP_NAME="${2:-}"

if [ -z "$APP_ID" ]; then
  echo "Usage: $(basename "$0") <app-id> [app-name]"
  echo ""
  echo "Arguments:"
  echo "  app-id       Unique identifier (lowercase, numbers, hyphens)"
  echo "  app-name    Display name (default: same as app-id)"
  echo ""
  echo "Examples:"
  echo "  $(basename "$0") my-game \"My Game\""
  echo "  $(basename "$0") calculator \"Calculator\""
  exit 1
fi

APP_NAME="${APP_NAME:-$APP_ID}"

case "$APP_ID" in
  .*|*/*|*:*|*" "*|*[A-Z]*)
    error "Invalid app-id. Use lowercase letters, numbers, and hyphens only."
    ;;
esac

APP_DIR="$APPS_DIR/$APP_ID"

if [ -d "$APP_DIR" ]; then
  error "App '$APP_ID' already exists at $APP_DIR"
fi

mkdir -p "$APPS_DIR"

log "Creating app: $APP_ID"
info "Name: $APP_NAME"
info "Framework: React (TypeScript)"
echo ""

log "Creating Vite project with template: react-ts..."

cd "$APPS_DIR"

# Use printf to answer "no" to interactive prompts
if ! printf 'no\nno\n' | bun create vite "$APP_ID" --template react-ts 2>&1 | head -20; then
  warn "bun create vite failed, trying with npx..."
  npx -y create-vite@latest "$APP_ID" --template react-ts 2>&1 || \
    error "Failed to create Vite project. Make sure bun or npm is available."
fi

if [ ! -d "$APP_DIR" ]; then
  error "Vite project directory not created: $APP_DIR"
fi

cd - > /dev/null

log "Injecting Fran Desktop integration..."

cat > "$APP_DIR/src/main.tsx" << 'MAINEOF'
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

declare const __APP_ID__: string;
const APP_ID = __APP_ID__;
const CONTAINER_ID = `app-container-${APP_ID}`;

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const timeout = 10000;

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }
      if (Date.now() - startTime >= timeout) {
        reject(new Error(`[${APP_ID}] Container #${CONTAINER_ID} not found`));
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

async function init() {
  try {
    const container = await waitForContainer();

    const fran = (window as unknown as { __FRAN_API__?: {
      registerAppInstance?: (appId: string, instance: unknown) => void
    }}).__FRAN_API__;

    const root = ReactDOM.createRoot(container);
    root.render(<App />);

    fran?.registerAppInstance?.(APP_ID, root);
    console.log(`[${APP_ID}] React app initialized`);
  } catch (err) {
    console.error(`[${APP_ID}] Failed to initialize:`, err);
  }
}

init();
MAINEOF

cat > "$APP_DIR/src/App.tsx" << 'APPEOF'
import { useState } from 'react';

const fran = (window as unknown as { __FRAN_API__?: {
  showNotification: (opts: { title: string; message: string }) => void;
  closeWindow: () => void;
} }).__FRAN_API__;

declare const __APP_ID__: string;
const APP_ID = __APP_ID__;

function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>{APP_ID}</h1>
      <p>Edit <code>src/App.tsx</code> to get started.</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
        <button onClick={() => setCount(c => c + 1)}>
          Count: {count}
        </button>
        <button onClick={() => fran?.showNotification({ title: APP_ID, message: `Count is ${count}` })}>
          Notify count
        </button>
        <button onClick={() => fran?.closeWindow()}>
          Close window
        </button>
      </div>
    </div>
  );
}

export default App;
APPEOF

cat > "$APP_DIR/manifest.json" << MANIFESTEOF
{
  "id": "$APP_ID",
  "name": "$APP_NAME",
  "version": "1.0.0",
  "icon": "📦",
  "window": {
    "defaultWidth": 800,
    "defaultHeight": 600,
    "minWidth": 400,
    "minHeight": 300,
    "canMaximize": true,
    "alwaysOnTop": false
  }
}
MANIFESTEOF

cat > "$APP_DIR/vite.config.ts" << VITEEOF
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineConfig({
  base: '',
  define: {
    '__APP_ID__': JSON.stringify(process.env.VITE_APP_ID || '$APP_ID'),
  },
  plugins: [
    // @ts-expect-error - Vite version compatibility
    cssInjectedByJsPlugin(),
    react(),
  ],
  build: {
    outDir: '../../dist-apps/$APP_ID',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/main.tsx',
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
VITEEOF

if [ -f "$APP_DIR/package.json" ]; then
  TEMP_PKG=$(mktemp)
  jq --arg id "$APP_ID" '.name = $id' "$APP_DIR/package.json" > "$TEMP_PKG" && \
    mv "$TEMP_PKG" "$APP_DIR/package.json"
fi

if [ -f "$APP_DIR/index.html" ]; then
  rm -f "$APP_DIR/index.html"
fi

log "Installing dependencies..."
(cd "$APP_DIR" && bun install --silent) || warn "Failed to install dependencies"

# Add vite-plugin-css-injected-by-js (required for Fran Desktop apps)
log "Adding vite-plugin-css-injected-by-js..."
(cd "$APP_DIR" && bun add -D vite-plugin-css-injected-by-js --silent) || warn "Failed to add css plugin"

echo ""
printf "${GREEN}✓ App created successfully!${NC}\n"
echo ""
printf "  ${CYAN}App ID:${NC}     $APP_ID\n"
printf "  ${CYAN}Name:${NC}       $APP_NAME\n"
printf "  ${CYAN}Framework:${NC}  React (TypeScript)\n"
printf "  ${CYAN}Location:${NC}   $APP_DIR\n"
echo ""
printf "  ${YELLOW}The apps-builder will detect and build automatically.${NC}\n"
printf "  ${YELLOW}Your app will appear in the launcher shortly.${NC}\n"
echo ""
