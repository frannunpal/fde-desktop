#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
HASH_FILE="$PROJECT_ROOT/.docker-build-hash"
WIKI_HASH_FILE="$PROJECT_ROOT/.wiki-build-hash"

cd "$PROJECT_ROOT"

# shellcheck source=scripts/lib/env.sh
source "$SCRIPT_DIR/lib/env.sh"
load_env
check_no_docker

log() { echo -e "\033[32m[Docker]\033[0m $1"; }
warn() { echo -e "\033[33m[Docker]\033[0m WARN: $1"; }
info() { echo -e "\033[36m[Docker]\033[0m $1"; }

compute_hash() {
    local hash=""
    for file in package.json bun.lock docker/Dockerfile docker/entrypoint.sh docker/seed-workspace.sh docker/nginx.dev.conf docker/nginx.prod.conf docker/supervisord.dev.conf docker/supervisord.prod.conf; do
        if [ -f "$file" ]; then
            hash+=$(md5sum "$file" | cut -d' ' -f1)
        fi
    done
    # Sources + build configs: adding/removing a package (or a vite alias)
    # must invalidate the image, or the container keeps serving a stale build.
    for file in vite.config.ts index.html tsconfig.app.json tsconfig.docker.json tsconfig.node.json src/Presentation/Components/Window/AppRegistry.tsx src/App.tsx; do
        if [ -f "$file" ]; then
            hash+=$(md5sum "$file" | cut -d' ' -f1)
        fi
    done
    # Package sources (aliases resolve here)
    if [ -d "packages" ]; then
        for f in $(find packages -name "*.ts" -o -name "*.tsx" -o -name "*.json" -o -name "*.css" | sort); do
            if [ -f "$f" ]; then
                hash+=$(md5sum "$f" | cut -d' ' -f1)
            fi
        done
    fi
    echo "$hash" | md5sum | cut -d' ' -f1
}

compute_wiki_hash() {
    find wiki/ -type f | sort | xargs md5sum 2>/dev/null | md5sum | cut -d' ' -f1
}

wiki_needs_rebuild() {
    if [ ! -d "public/wiki" ] || [ -z "$(ls -A public/wiki 2>/dev/null)" ]; then
        log "public/wiki/ is missing or empty, building wiki..."
        return 0
    fi
    if [ ! -f "$WIKI_HASH_FILE" ]; then
        log "No previous wiki hash found, building wiki..."
        return 0
    fi
    local current
    current=$(compute_wiki_hash)
    local saved
    saved=$(cat "$WIKI_HASH_FILE")
    if [ "$current" != "$saved" ]; then
        log "wiki/ content changed, rebuilding wiki..."
        return 0
    fi
    log "Wiki content unchanged, skipping wiki build"
    return 1
}

build_wiki() {
    log "Building wiki with Quartz..."
    bun run build:wiki
    compute_wiki_hash > "$WIKI_HASH_FILE"
    log "Wiki built and hash saved"
}

container_exists() {
    docker compose ps -q prod 2>/dev/null | grep -q .
}

container_running() {
    local state
    state=$(docker compose ps prod --format json 2>/dev/null | jq -r '.State' 2>/dev/null || echo "")
    [ "$state" = "running" ]
}

health_ready() {
    curl -s -m 5 http://127.0.0.1:5173 > /dev/null 2>&1 && return 0
    curl -s -m 5 http://localhost:5173 > /dev/null 2>&1 && return 0
    return 1
}

image_exists() {
    docker image inspect fde-desktop-prod:latest > /dev/null 2>&1
}

needs_rebuild() {
    if [ "$FORCE_REBUILD" = "true" ]; then
        log "Force rebuild requested"
        return 0
    fi

    if ! image_exists; then
        log "No Docker image found, need to build"
        return 0
    fi

    if [ ! -f "$HASH_FILE" ]; then
        log "No previous build hash found, need to build"
        return 0
    fi

    local current_hash
    current_hash=$(compute_hash)
    local saved_hash
    saved_hash=$(cat "$HASH_FILE")

    if [ "$current_hash" != "$saved_hash" ]; then
        log "Files changed since last build, rebuilding..."
        return 0
    fi

    log "No relevant files changed, skipping build"
    return 1
}

save_hash() {
    compute_hash > "$HASH_FILE"
    log "Build hash saved: $(cat "$HASH_FILE")"
}

wait_for_ready() {
    log "Waiting for container to be ready..."
    local max_retries=180
    local retry=0
    local wait_time=3

    while [ $retry -lt $max_retries ]; do
        if health_ready; then
            log "Container ready after ${retry}s!"
            return 0
        fi

        if [ $wait_time -lt 15 ]; then
            wait_time=$((wait_time * 2))
        fi

        sleep $wait_time
        retry=$((retry + wait_time))

        if [ $((retry % 15)) -eq 0 ]; then
            info "Still waiting... (${retry}s elapsed)"
            docker logs fde-desktop-prod-1 --tail 3 2>/dev/null || true
            docker port fde-desktop-prod-1 5173 2>/dev/null || true
        fi
    done

    warn "Container not ready after ${max_retries}s"
    docker logs fde-desktop-prod-1 --tail 30
    docker port fde-desktop-prod-1
    return 1
}

FORCE_REBUILD="false"
NO_CACHE="false"
for arg in "$@"; do
    case $arg in
        --force-rebuild)
            FORCE_REBUILD="true"
            shift
            ;;
        --no-cache)
            NO_CACHE="true"
            shift
            ;;
    esac
done

if container_running && health_ready; then
    log "Container already running and ready, skipping setup"
    exit 0
fi

if container_exists && ! container_running; then
    log "Found stopped container, removing..."
    docker compose down
fi

# Build wiki before docker build if content changed (runs outside Docker)
if wiki_needs_rebuild; then
    build_wiki
fi


if needs_rebuild; then
    log "Building Docker image with progress output..."
    if [ "$NO_CACHE" = "true" ]; then
        docker compose build prod --progress=plain --no-cache
    else
        docker compose build prod --progress=plain
    fi
    save_hash
else
    log "Using existing Docker image"
fi

log "Starting Docker container..."
docker compose up prod -d

if ! wait_for_ready; then
    warn "Tests may fail due to container not being ready"
    exit 1
fi

exit 0
