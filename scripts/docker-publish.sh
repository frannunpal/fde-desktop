#!/bin/bash
# Publish production image to GitHub Container Registry
# Usage: bun run publish

set -e

IMAGE_REGISTRY="ghcr.io/frannunpal/fde-desktop"
LOCAL_IMAGE="fde-desktop-prod"
GH_USER="frannunpal"

echo "============================================"
echo "  Publish FDE Desktop to GitHub Container Registry"
echo "============================================"
echo ""

# Get GitHub username from git remote if available
get_github_user() {
    local remote_url
    remote_url=$(git remote get-url origin 2>/dev/null || echo "")
    
    if [[ "$remote_url" =~ github\.com[:/]([^/]+) ]]; then
        echo "${BASH_REMATCH[1]}"
        return 0
    fi
    echo "$GH_USER"
}

# Check if already authenticated to ghcr.io
check_docker_auth() {
    if [ -f "$HOME/.docker/config.json" ]; then
        if grep -q '"ghcr.io"' "$HOME/.docker/config.json" 2>/dev/null; then
            return 0
        fi
    fi
    return 1
}

# Authenticate using gh CLI token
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

# Authenticate with manual PAT
auth_with_pat() {
    echo ""
    echo "Authentication Required"
    echo "----------------------"
    echo "To publish to ghcr.io, you need a Personal Access Token (PAT) with 'write:packages' scope."
    echo ""
    echo "Create one at: https://github.com/settings/tokens/new?scopes=write:packages"
    echo ""
    echo "Tip: If you have GitHub CLI installed, run 'gh auth login' first."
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

# Step 1: Check and setup authentication
echo "Step 1: Checking authentication..."

if check_docker_auth; then
    echo "Already authenticated to ghcr.io"
else
    echo "Not authenticated to ghcr.io"
    
    # Try gh CLI first
    if auth_with_gh; then
        echo "Successfully authenticated via GitHub CLI!"
    else
        # Fall back to manual PAT
        auth_with_pat
    fi
fi

# Step 2: Build production image (multi-arch)
echo ""
echo "Step 2: Building production image (multi-arch: linux/amd64, linux/arm64)..."
echo "Building with USER_ID=$(id -u) GROUP_ID=$(id -g)..."

docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --build-arg USER_ID=$(id -u) \
  --build-arg GROUP_ID=$(id -g) \
  --target production \
  -t "$LOCAL_IMAGE" \
  --load \
  .

if [ $? -ne 0 ]; then
    echo "Error: Build failed"
    exit 1
fi

echo "Build completed successfully!"

# Step 3: Ask for tag
echo ""
echo "Step 3: Tag selection"
echo "----------------------"
echo "Image will be published as: $IMAGE_REGISTRY:<tag>"
echo ""
echo "Examples: latest, v0.2.0, v0.2.0-rc1, 2024-01-15"
echo ""
read -p "Enter the tag for this image: " TAG

if [ -z "$TAG" ]; then
    echo "Error: Tag cannot be empty"
    exit 1
fi

# Validate tag (basic validation - alphanumeric, dots, hyphens)
if ! [[ "$TAG" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    echo "Error: Invalid tag. Tags can only contain alphanumeric characters, dots, hyphens and underscores."
    exit 1
fi

# Step 4: Tag the image
FULL_IMAGE_NAME="$IMAGE_REGISTRY:$TAG"
echo ""
echo "Step 4: Tagging image..."
echo "Tagging $LOCAL_IMAGE as $FULL_IMAGE_NAME"
docker tag "$LOCAL_IMAGE" "$FULL_IMAGE_NAME"

if [ $? -ne 0 ]; then
    echo "Error: Tagging failed"
    exit 1
fi

# Step 5: Push to ghcr.io
echo ""
echo "Step 5: Pushing to GitHub Container Registry..."
docker push "$FULL_IMAGE_NAME"

if [ $? -ne 0 ]; then
    echo "Error: Push failed"
    exit 1
fi

echo ""
echo "============================================"
echo "  Successfully published!"
echo "============================================"
echo ""
echo "Image: $FULL_IMAGE_NAME"
echo ""
echo "View your package at:"
echo "https://github.com/frannunpal/fde-desktop/pkgs/container/fde-desktop"
echo ""