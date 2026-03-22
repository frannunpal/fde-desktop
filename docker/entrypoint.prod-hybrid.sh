#!/bin/sh
set -e

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m'

# Use localhost for display (container hostname is not useful)
# EXTERNAL_PORT is the port exposed to the user (from docker-compose)
HOSTNAME="localhost"
EXTERNAL_PORT=${EXTERNAL_PORT:-8080}

echo ""
echo "${CYAN}============================================${NC}"
echo "${CYAN}     ${BOLD}fran-desktop Production Server${NC}"
echo "${CYAN}============================================${NC}"
echo ""
echo "  ${GREEN}Environment:${NC}  production"
echo "  ${GREEN}Hostname:${NC}     ${HOSTNAME}"
echo "  ${GREEN}Port:${NC}         ${EXTERNAL_PORT}"
echo ""
echo "  ${YELLOW}Access the app at:${NC}"
echo "  ${BOLD}  http://${HOSTNAME}:${EXTERNAL_PORT}${NC}"
echo ""
echo "  ${YELLOW}Available endpoints:${NC}"
echo "    /              - Main application"
echo "    /storybook/    - Storybook documentation"
echo "    /dist-apps/    - Dynamic apps manifest"
echo "    /health        - Health check"
echo "    /api/*         - API endpoints"
echo ""
echo "  ${YELLOW}Developer features:${NC}"
echo "    - Apps watcher: monitoring ./apps/ for changes"
echo "    - Terminal PTY: available at /api/pty"
echo "    - Filesystem: mounted at /app/workspace"
echo ""
echo "${CYAN}============================================${NC}"
echo ""

# Start supervisord
exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf