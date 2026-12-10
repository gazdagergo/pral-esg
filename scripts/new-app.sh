#!/usr/bin/env bash
# Fork the starter into a fresh app folder next to the kit, with its own git history.
#   bash scripts/new-app.sh <name> [--github]
# --github also creates a PRIVATE repo kaszaszsombor-hue/<name> and pushes to it.
set -euo pipefail
NAME="${1:?Usage: new-app.sh <name> [--github]}"
[[ "$NAME" =~ ^[a-z0-9-]+$ ]] || { echo "Use lowercase letters, digits and dashes."; exit 1; }
KIT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$(dirname "$KIT")/$NAME"
[ -e "$DEST" ] && { echo "$DEST already exists."; exit 1; }
mkdir -p "$DEST"
git -C "$KIT" archive HEAD | tar -x -C "$DEST"
cd "$DEST"
rm -f docs/REHEARSAL-*.md
sed -i "s/\"name\": \"hackathon-app\"/\"name\": \"$NAME\"/" package.json
git init -q -b main
git config user.name "$(git -C "$KIT" config user.name)"; git config user.email "$(git -C "$KIT" config user.email)"
git add -A
git commit -qm "Start $NAME from hackathon-kit" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
bun install >/dev/null
if [ "${2:-}" = "--github" ]; then
  gh repo create "kaszaszsombor-hue/$NAME" --private --source . --push
fi
echo "Ready: $DEST  (next: cd there, powershell -File scripts\set-key.ps1, bun run dev)"
