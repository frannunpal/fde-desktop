#!/bin/sh
# Seed workspace from fs-manifest.json
#
# Behavior:
# - If WORKSPACE_PATH ends with /app/workspace: seed files from manifest
# - Otherwise: only create folders (no files)
# - If workspace has content: skip
#
# Environment variables:
#   WORKSPACE_PATH - Path to workspace (default: /app/workspace)
#   PUBLIC_PATH    - Path to public folder (default: /app/public)
#   MANIFEST_FILE  - Path to manifest file (default: /app/public/fs-manifest.json)

set -e

WORKSPACE_PATH="${WORKSPACE_PATH:-/app/workspace}"
PUBLIC_PATH="${PUBLIC_PATH:-/app/public}"
MANIFEST_FILE="${MANIFEST_FILE:-/app/public/fs-manifest.json}"
DEFAULT_FOLDERS="Desktop Documents Images Games"

log() { printf "[Seed] %s\n" "$1"; }
warn() { printf "[Seed] WARN: %s\n" "$1"; }

# Create default folders
create_folders() {
  log "Creating folders in $WORKSPACE_PATH..."
  for folder in $DEFAULT_FOLDERS; do
    mkdir -p "$WORKSPACE_PATH/$folder"
  done
}

# Check if workspace is empty (no files, only empty dirs counts as empty)
is_workspace_empty() {
  [ ! -d "$WORKSPACE_PATH" ] && return 0
  # Check if there are any actual files (not just empty directories)
  file_count=$(find "$WORKSPACE_PATH" -type f 2>/dev/null | wc -l)
  [ "$file_count" -eq 0 ]
}

# Check if path should receive full seed (ends with /app/workspace)
should_seed_files() {
  case "$WORKSPACE_PATH" in
    */app/workspace) return 0 ;;
    /app/workspace) return 0 ;;
    *) return 1 ;;
  esac
}

# Seed files from manifest
seed_files() {
  if [ ! -f "$MANIFEST_FILE" ]; then
    warn "Manifest not found: $MANIFEST_FILE"
    return 1
  fi

  log "Seeding files from manifest..."

  # Create folders from manifest
  folders=$(jq -r '.folders[]' "$MANIFEST_FILE" 2>/dev/null)
  for folder in $folders; do
    mkdir -p "$WORKSPACE_PATH/$folder"
  done

  # Copy files from manifest
  file_count=0
  while IFS= read -r line; do
    [ -z "$line" ] && continue

    name=$(echo "$line" | jq -r '.name')
    folder=$(echo "$line" | jq -r '.folder')
    url=$(echo "$line" | jq -r '.url')

    src="$PUBLIC_PATH/$url"
    dst="$WORKSPACE_PATH/$folder/$name"

    if [ -f "$src" ]; then
      mkdir -p "$(dirname "$dst")"
      cp "$src" "$dst"
      file_count=$((file_count + 1))
      log "  Copied: $folder/$name"
    else
      warn "File not found: $src"
    fi
  done <<EOF
$(jq -c '.files[]' "$MANIFEST_FILE" 2>/dev/null)
EOF

  log "Seeded $file_count files"
}

# Main entry point
main() {
  mkdir -p "$WORKSPACE_PATH"

  # Custom workspace path - only create folders
  if ! should_seed_files; then
    log "Custom WORKSPACE_PATH: $WORKSPACE_PATH"
    log "Creating folders only (no files)"
    create_folders
    exit 0
  fi

  # Force reset: wipe workspace and re-seed
  if [ "${FORCE_RESET:-0}" = "1" ]; then
    log "Force reset: wiping workspace..."
    for entry in "$WORKSPACE_PATH"/*/; do
      [ -e "$entry" ] && rm -rf "$entry"
    done
    for entry in "$WORKSPACE_PATH"/*; do
      [ -f "$entry" ] && rm -f "$entry"
    done
    create_folders
    seed_files
    exit 0
  fi

  # Workspace already has content - skip
  if ! is_workspace_empty; then
    log "Workspace has content, skipping seed"
    exit 0
  fi

  # Seed from manifest
  create_folders
  seed_files
}

main "$@"