#!/bin/bash
# Start production environment
# Usage: ./scripts/docker-prod.sh [build]

set -e

echo "Starting production environment..."

# Check if build is needed
if [ "$1" = "build" ]; then
    echo "Building prod image..."
    docker compose --profile prod build
fi

# Start prod environment
docker compose --profile prod up