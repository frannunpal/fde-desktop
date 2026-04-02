#!/bin/bash

# Script to publish @fde-desktop/fde-core to NPM
# Usage: bun run publish:npm

set -e

# Load .env if exists
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

# Check for NPM_TOKEN
if [ -z "$NPM_TOKEN" ]; then
  echo "Error: NPM_TOKEN not found"
  echo "Please create a .env file with:"
  echo "  NPM_TOKEN=your_token_here"
  echo ""
  echo "Or create a Granular Access Token at:"
  echo "  https://www.npmjs.com/settings/frannunpal/tokens"
  exit 1
fi

# Create temporary .npmrc for auth
NPMRC_PATH=$(mktemp)
trap "rm -f $NPMRC_PATH" EXIT
echo "//registry.npmjs.org/:_authToken=$NPM_TOKEN" > "$NPMRC_PATH"

# Build and test
echo "Building package..."
cd packages/core
bun run build

echo "Running tests..."
bun run test

echo "Publishing to NPM..."
NPM_CONFIG_USERCONFIG="$NPMRC_PATH" npm publish --access public

echo "✅ Published successfully!"
