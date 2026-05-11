#!/bin/bash
# Start production environment
# Usage: ./scripts/docker-prod.sh [build]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=scripts/lib/env.sh
source "$SCRIPT_DIR/lib/env.sh"
load_env
check_no_docker

echo "Starting production environment..."

# Check if build is needed
if [ "$1" = "build" ]; then
    echo "Building prod image..."
    docker compose --profile prod build
fi

# Start prod environment
docker compose --profile prod up