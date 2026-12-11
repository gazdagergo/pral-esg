#!/usr/bin/env bash
# No-server fallback: build on this laptop, run the production server here, and share it with a
# temporary public https link. The laptop must stay awake and online during judging.
#
# Needs: the key in .env (scripts/set-key.ps1) and cloudflared (one-time: winget install
# Cloudflare.cloudflared). Without cloudflared it still runs locally on http://localhost:3000.
set -euo pipefail
cd "$(dirname "$0")/.."
bun run build
set -a; [ -f .env ] && . ./.env; set +a
PORT=3000 node .output/server/index.mjs &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 2
curl -s -o /dev/null -w "local: %{http_code}\n" http://localhost:3000/
if command -v cloudflared >/dev/null; then
  echo "Public link appears below (https://....trycloudflare.com). Ctrl+C stops everything."
  cloudflared tunnel --no-autoupdate --url http://localhost:3000
else
  echo "cloudflared is not installed: the app runs only on http://localhost:3000 (Ctrl+C stops)."
  wait $SERVER
fi
