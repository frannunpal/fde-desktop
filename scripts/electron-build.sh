#!/usr/bin/env bash
set -e

PLATFORM="${1:-linux}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
STAGING_DIR="$(mktemp -d)"
trap "rm -rf '$STAGING_DIR'" EXIT

# Copy electron source files
cp -r "$ROOT_DIR/electron/." "$STAGING_DIR/"

VERSION=$(node -p "require('$ROOT_DIR/package.json').version")
ELECTRON_VERSION=$(node -p "require('$ROOT_DIR/node_modules/electron/package.json').version")

# Minimal package.json with npm as packageManager — no workspaces, no bun
# electron-builder reads this and skips bun workspace traversal
cat > "$STAGING_DIR/package.json" <<EOF
{
  "name": "fde-desktop",
  "version": "$VERSION",
  "main": "main.cjs",
  "packageManager": "npm@10.0.0",
  "devDependencies": {
    "electron": "$ELECTRON_VERSION"
  },
  "dependencies": {}
}
EOF

# Install only electron in staging — npm install is fast (uses electron cache)
# This avoids symlinking root node_modules which exposes bun workspace root
cd "$STAGING_DIR"
npm install --prefer-offline --no-audit --no-fund 2>/dev/null

# Run electron-builder from staging — outside monorepo, bun can't find workspace root
# Pass output dir explicitly so artifacts land in the repo's release/ folder
"$ROOT_DIR/node_modules/.bin/electron-builder" "--$PLATFORM" \
  --config "$ROOT_DIR/electron-builder.yml" \
  --pd "$STAGING_DIR" \
  -c.directories.output="$ROOT_DIR/release"

# Cleanup handled by trap on EXIT
