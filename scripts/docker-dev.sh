#!/bin/bash
# Start development environment
# Usage: ./scripts/docker-dev.sh [build]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib/env.sh
source "$SCRIPT_DIR/lib/env.sh"
load_env
check_no_docker

echo "Starting development environment..."

# Check if build is needed
if [ "$1" = "build" ]; then
    echo "Building dev image..."
    docker compose --profile dev build
fi

# Start dev environment
docker compose --profile dev up