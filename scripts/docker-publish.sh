#!/bin/bash
# Publish production image to GitHub Container Registry
# Usage: ./scripts/docker-publish.sh [tag] [--platform <amd64|arm64|all>]
#   tag: Image tag (default: prompts for input)
#   --platform, -p: Target platform. Accepts amd64, arm64, all,
#                   linux/amd64, linux/arm64. Default: all (multi-arch).
#
# Default builds for linux/amd64 + linux/arm64 using Docker Buildx.
# Requires: Docker with buildx support, QEMU for cross-arch emulation.
#
# Setup (one-time):
#   docker buildx create --name multiarch --driver docker-container --use --bootstrap
#   docker run --privileged --rm tonistiigi/binfmt --install all

set -e

IMAGE_FDE="ghcr.io/frannunpal/fde-desktop"
IMAGE_PAGES="ghcr.io/frannunpal/frannunpal.github.io"
IMAGE="$IMAGE_FDE"
GH_USER="frannunpal"
AMD="linux/amd64"
ARM="linux/arm64"
PLATFORMS_DEFAULT="$AMD,$ARM"

# ── Argument parsing ──

TAG=""
PLATFORM_ARG=""

while [ $# -gt 0 ]; do
    case "$1" in
        --platform|-p)
            if [ -z "${2:-}" ]; then
                echo "Error: $1 requires a value (amd64, arm64, all, linux/amd64, linux/arm64)"
                exit 1
            fi
            PLATFORM_ARG="$2"
            shift 2
            ;;
        --platform=*)
            PLATFORM_ARG="${1#--platform=}"
            shift
            ;;
        -p=*)
            PLATFORM_ARG="${1#-p=}"
            shift
            ;;
        -*)
            echo "Error: unknown flag '$1'"
            echo "Usage: $0 [tag] [--platform <amd64|arm64|all>]"
            exit 1
            ;;
        *)
            if [ -n "$TAG" ]; then
                echo "Error: unexpected positional argument '$1' (tag already set to '$TAG')"
                exit 1
            fi
            TAG="$1"
            shift
            ;;
    esac
done

case "$PLATFORM_ARG" in
    ""|all|linux/amd64,linux/arm64)
        PLATFORMS="$PLATFORMS_DEFAULT"
        ;;
    amd64|linux/amd64)
        PLATFORMS="$AMD"
        ;;
    arm64|linux/arm64)
        PLATFORMS="$ARM"
        ;;
    *)
        echo "Error: invalid --platform value '$PLATFORM_ARG'"
        echo "Accepted: amd64, arm64, all, linux/amd64, linux/arm64"
        exit 1
        ;;
esac

echo "============================================"
echo "  Publish FDE Desktop to GHCR"
echo "============================================"
echo ""
echo "Platforms: $PLATFORMS"
echo ""

# ── Auth ──

get_github_user() {
    local remote_url
    remote_url=$(git remote get-url origin 2>/dev/null || echo "")
    if [[ "$remote_url" =~ github\.com[:/]([^/]+) ]]; then
        echo "${BASH_REMATCH[1]}"
        return 0
    fi
    echo "$GH_USER"
}

check_docker_auth() {
    if [ -f "$HOME/.docker/config.json" ]; then
        if grep -q '"ghcr.io"' "$HOME/.docker/config.json" 2>/dev/null; then
            return 0
        fi
    fi
    return 1
}

auth_with_gh() {
    if command -v gh &>/dev/null; then
        echo "Using GitHub CLI authentication..."
        local token
        token=$(gh auth token 2>/dev/null)
        if [ -n "$token" ]; then
            local user
            user=$(gh api user --jq '.login' 2>/dev/null || echo "$GH_USER")
            echo "$token" | docker login ghcr.io -u "$user" --password-stdin
            return $?
        fi
    fi
    return 1
}

auth_with_pat() {
    echo ""
    echo "Authentication Required"
    echo "----------------------"
    echo "To publish to ghcr.io, you need a PAT with 'write:packages' scope."
    echo "Create one at: https://github.com/settings/tokens/new?scopes=write:packages"
    echo ""
    read -p "Enter your GitHub PAT (input hidden): " -s CR_PAT
    echo ""
    if [ -z "$CR_PAT" ]; then
        echo "Error: PAT cannot be empty"
        exit 1
    fi
    local user
    user=$(get_github_user)
    echo "Authenticating..."
    echo "$CR_PAT" | docker login ghcr.io -u "$user" --password-stdin
    if [ $? -ne 0 ]; then
        echo "Error: Authentication failed"
        exit 1
    fi
    echo "Successfully authenticated!"
}

# Step 1: Auth
echo "Step 1: Checking authentication..."
if check_docker_auth; then
    echo "Already authenticated to ghcr.io"
else
    echo "Not authenticated to ghcr.io"
    if auth_with_gh; then
        echo "Authenticated via GitHub CLI!"
    else
        auth_with_pat
    fi
fi

# ── Buildx setup ──

echo ""
echo "Step 2: Setting up buildx..."
BUILDER_NAME="multiarch"

if ! docker buildx inspect "$BUILDER_NAME" >/dev/null 2>&1; then
    echo "Creating buildx builder '$BUILDER_NAME'..."
    docker buildx create --name "$BUILDER_NAME" --driver docker-container --use --bootstrap
else
    echo "Builder '$BUILDER_NAME' already exists, using it."
    docker buildx use "$BUILDER_NAME"
fi

# ── Tag ──

if [ -z "$TAG" ]; then
    echo ""
    echo "Step 3: Choose tag"
    echo "------------------"
    echo "Image: $IMAGE:<tag>"
    echo "Examples: latest, v0.4.25, v0.4.25-rc1, 2026-04-17"
    echo ""
    read -p "Enter the tag for this image: " TAG
fi

if [ -z "$TAG" ]; then
    echo "Error: Tag cannot be empty"
    exit 1
fi

if ! [[ "$TAG" =~ ^[a-zA-Z0-9_][a-zA-Z0-9._-]*$ ]]; then
    echo "Error: Invalid tag '$TAG'. Must start with alphanumeric or underscore;"
    echo "       allowed characters: letters, digits, dots, hyphens, underscores."
    exit 1
fi

# ── Build & Push ──

echo ""
echo "Step 3: Build and push image"
echo "-----------------------------------------"
echo "Images:"
echo "  $IMAGE_FDE:$TAG"
echo "  $IMAGE_PAGES:$TAG"
echo "Platforms: $PLATFORMS"
echo ""

docker buildx build \
  --platform "$PLATFORMS" \
  --build-arg USER_ID=1000 \
  --build-arg GROUP_ID=1000 \
  --target production \
  -f docker/Dockerfile \
  -t "$IMAGE_FDE:$TAG" \
  -t "$IMAGE_PAGES:$TAG" \
  --provenance=false \
  --sbom=false \
  --push \
  .

if [ $? -ne 0 ]; then
    echo "Error: Build and push failed"
    exit 1
fi

echo ""
echo "============================================"
echo "  Successfully published!"
echo "============================================"
echo ""
echo "  $IMAGE_FDE:$TAG"
echo "  $IMAGE_PAGES:$TAG"
echo "  Platforms: $PLATFORMS"
echo ""
echo "Pull with:"
echo "  docker pull $IMAGE_FDE:$TAG"
echo "  docker pull $IMAGE_PAGES:$TAG"
echo ""
echo "View at:"
echo "  https://github.com/frannunpal/fde-desktop/pkgs/container/fde-desktop"
echo "  https://github.com/users/frannunpal/packages/container/package/frannunpal.github.io"
echo ""