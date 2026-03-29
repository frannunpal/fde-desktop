#!/bin/sh
# prod-reset.sh — Periodic prod reset sidecar script.
#
# Environment variables (all optional, defaults shown):
#   RESET_INTERVAL_S   — seconds between full resets           (default: 900 = 15 min)
#   WARN_BEFORE_S      — seconds before reset to send warning  (default: 60  = 1 min)
#   STARTUP_WAIT_S     — seconds to wait for prod on first run (default: 15)
#   API_HOST           — prod API base URL                     (default: http://prod:8080)

set -e

RESET_INTERVAL_S="${RESET_INTERVAL_S:-900}"
WARN_BEFORE_S="${WARN_BEFORE_S:-60}"
STARTUP_WAIT_S="${STARTUP_WAIT_S:-15}"
API_HOST="${API_HOST:-http://prod:8080}"

notify() {
  TITLE="$1"
  MSG="$2"
  ICON="$3"
  wget -qO- \
    --post-data="{\"type\":\"notification\",\"appId\":\"system\",\"timestamp\":$(date +%s)000,\"title\":\"${TITLE}\",\"message\":\"${MSG}\",\"fcIcon\":\"${ICON}\"}" \
    --header="Content-Type: application/json" \
    "${API_HOST}/api/hmr/broadcast" || true
}

schedule() {
  NEXT_RESET_AT=$(( $(date +%s) * 1000 + RESET_INTERVAL_S * 1000 ))
  wget -qO- \
    --post-data="{\"nextResetAt\":${NEXT_RESET_AT},\"warnBeforeMs\":$(( WARN_BEFORE_S * 1000 ))}" \
    --header="Content-Type: application/json" \
    "${API_HOST}/api/hmr/reset-schedule" || true
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Next reset in ${RESET_INTERVAL_S}s, warning at -${WARN_BEFORE_S}s"
}

echo "[prod-reset] Starting. RESET_INTERVAL_S=${RESET_INTERVAL_S} WARN_BEFORE_S=${WARN_BEFORE_S}"

sleep "${STARTUP_WAIT_S}"
schedule

while true; do
  sleep "${RESET_INTERVAL_S}"

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Notifying reset..."
  notify "Server Resetting" "The environment is being wiped and rebuilt. Back in ~2 minutes." "FcRefresh"
  sleep 2

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Stopping prod and wiping volumes..."
  docker compose down prod --volumes

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Rebuilding prod (no cache)..."
  docker compose build --no-cache prod

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Starting prod..."
  docker compose up -d prod

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Waiting for prod to be healthy..."
  sleep "${STARTUP_WAIT_S}"

  notify "Server Ready" "Environment reset complete. Workspace has been wiped." "FcCheckmark"
  schedule

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] Reset complete."
done
