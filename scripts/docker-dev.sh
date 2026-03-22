#!/bin/bash
# Start development environment
# Usage: ./scripts/docker-dev.sh [build]

set -e

echo "Starting development environment..."

# Check if build is needed
if [ "$1" = "build" ]; then
    echo "Building dev image..."
    docker compose --profile dev build
fi

# Start dev environment
docker compose --profile dev up