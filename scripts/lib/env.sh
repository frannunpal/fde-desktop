#!/bin/bash
# Shared environment utilities for FDE Desktop scripts

_LIB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
_PROJECT_ROOT="$(dirname "$(dirname "$_LIB_DIR")")"

load_env() {
    if [ -f "$_PROJECT_ROOT/.env" ]; then
        set -a
        # shellcheck source=/dev/null
        source "$_PROJECT_ROOT/.env"
        set +a
    fi
}

# Exit with a clear message when NO_DOCKER=true is set in .env
check_no_docker() {
    if [ "${NO_DOCKER}" = "true" ]; then
        echo "[env] NO_DOCKER=true — skipping Docker operation"
        exit 0
    fi
}
