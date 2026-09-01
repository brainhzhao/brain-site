#!/usr/bin/env bash
# Launch Chrome/Chromium with a remote debugging port so the agent can attach
# to it via CDP (TAKEOVER mode). Log in to your sites in THIS window; the agent
# will then be able to drive those tabs with your existing session.
#
# Usage:
#   ./scripts/start-chrome-debug.sh [PORT]
# Then set in .env:
#   BROWSER_CDP_URL=http://localhost:PORT   (default 9222)
set -euo pipefail

PORT="${1:-9222}"
PROFILE_DIR="${CHROME_AGENT_PROFILE:-$HOME/.chrome-agent}"
mkdir -p "$PROFILE_DIR"

# Resolve a Chrome/Chromium binary per platform.
find_chrome() {
  case "$(uname -s)" in
    Darwin)
      for p in \
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
        "/Applications/Chromium.app/Contents/MacOS/Chromium" \
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"; do
        [ -x "$p" ] && { echo "$p"; return; }
      done
      ;;
    Linux)
      for p in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge; do
        command -v "$p" >/dev/null 2>&1 && { command -v "$p"; return; }
      done
      ;;
  esac
  return 1
}

CHROME="$(find_chrome)" || {
  echo "ERROR: could not find Chrome/Chromium/Edge. Install one or edit this script." >&2
  exit 1
}

echo "Launching: $CHROME"
echo "  debug port : $PORT"
echo "  profile dir: $PROFILE_DIR"
echo "  -> after it opens, set BROWSER_CDP_URL=http://localhost:$PORT in .env"

exec "$CHROME" \
  --remote-debugging-port="$PORT" \
  --user-data-dir="$PROFILE_DIR" \
  --no-first-run \
  --no-default-browser-check
