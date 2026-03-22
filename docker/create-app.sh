#!/bin/sh
# create-app.sh - Create a new app from template
# Usage: ./create-app.sh <app-id> [app-name]

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TEMPLATE_DIR="$(dirname "$SCRIPT_DIR")/apps/example-app"
APPS_DIR="${APPS_PATH:-$(dirname "$SCRIPT_DIR")/apps}"

APP_ID="${1:-}"
APP_NAME="${2:-My App}"

# Validation
if [ -z "$APP_ID" ]; then
  echo "Usage: $(basename "$0") <app-id> [app-name]"
  echo ""
  echo "Examples:"
  echo "  $(basename "$0") my-game \"My Game\""
  echo "  $(basename "$0") calculator"
  exit 1
fi

# Validate app-id format
case "$APP_ID" in
  .*|*/*|*:*|*" "*)
    echo "Error: Invalid app-id. Use lowercase letters, numbers, and hyphens only."
    echo "  Examples: my-app, calculator, game-2048"
    exit 1
    ;;
esac

# Check if template exists
if [ ! -d "$TEMPLATE_DIR" ]; then
  echo "Error: Template directory not found: $TEMPLATE_DIR"
  exit 1
fi

APP_DIR="$APPS_DIR/$APP_ID"

# Check if app already exists
if [ -d "$APP_DIR" ]; then
  echo "Error: App '$APP_ID' already exists at $APP_DIR"
  exit 1
fi

echo "Creating app: $APP_ID"
echo "Name: $APP_NAME"
echo ""

# Copy template
cp -r "$TEMPLATE_DIR" "$APP_DIR"

# Replace placeholders in all files
for file in "$APP_DIR"/**/* "$APP_DIR"/*; do
  [ -f "$file" ] || continue
  
  # Replace on all platforms
  sed -i "s/example-app/$APP_ID/g" "$file" 2>/dev/null || true
  sed -i "s/Example App/$APP_NAME/g" "$file" 2>/dev/null || true
done

# Update manifest.json if exists
if [ -f "$APP_DIR/manifest.json" ]; then
  tmp=$(mktemp)
  jq --arg id "$APP_ID" --arg name "$APP_NAME" '.id = $id | .name = $name' "$APP_DIR/manifest.json" > "$tmp" 2>/dev/null && \
    mv "$tmp" "$APP_DIR/manifest.json" || \
    rm -f "$tmp"
fi

# Update package.json if exists
if [ -f "$APP_DIR/package.json" ]; then
  tmp=$(mktemp)
  jq --arg name "$APP_ID" '.name = $name' "$APP_DIR/package.json" > "$tmp" 2>/dev/null && \
    mv "$tmp" "$APP_DIR/package.json" || \
    rm -f "$tmp"
fi

# Update vite.config.ts outDir if exists
if [ -f "$APP_DIR/vite.config.ts" ]; then
  sed -i "s|outDir: '../../dist-apps/[^']*'|outDir: '../../dist-apps/$APP_ID'|g" "$APP_DIR/vite.config.ts" 2>/dev/null || true
fi

echo "✓ App created at: $APP_DIR"
echo ""
echo "Next steps:"
echo "  cd $APP_DIR"
echo "  bun install"
echo "  bun run dev     # Start development server"
echo ""
echo "Edit src/App.vue to start building your app!"