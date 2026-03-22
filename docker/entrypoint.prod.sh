#!/bin/sh
set -e

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m'

# Get hostname (fallback to localhost)
HOSTNAME=${HOSTNAME:-localhost}
PORT=${PORT:-80}

echo ""
echo "${CYAN}============================================${NC}"
echo "${CYAN}     ${BOLD}fran-desktop Production Server${NC}"
echo "${CYAN}============================================${NC}"
echo ""
echo "  ${GREEN}Environment:${NC}  production"
echo "  ${GREEN}Hostname:${NC}     ${HOSTNAME}"
echo "  ${GREEN}Port:${NC}         ${PORT}"
echo ""
echo "  ${YELLOW}Access the app at:${NC}"
echo "  ${BOLD}  http://${HOSTNAME}:${PORT}${NC}"
echo ""
echo "  ${YELLOW}Available endpoints:${NC}"
echo "    /              - Main application"
echo "    /storybook/    - Storybook documentation"
echo "    /dist-apps/    - Dynamic apps"
echo "    /health        - Health check"
echo ""
echo "${CYAN}============================================${NC}"
echo ""

# Start nginx in foreground
exec nginx -g "daemon off;"