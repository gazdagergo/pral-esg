#!/usr/bin/env bash
# Hackathon deploy, modelled on finora-deploy.sh: builds a full git sha of THIS repo on the
# Hetzner server inside a throwaway bun container, keeps it in /opt/hackathon/releases/<sha>, and
# makes it live with /opt/hackathon/activate.sh.
#
# It changes nothing outside /opt/hackathon. It needs the one-time server setup described in
# docs/HACKATHON.md ("Szerver: egyszeri beállítás"); until that exists it stops before uploading.
# Live (after setup): https://hack.178-105-171-46.sslip.io
set -euo pipefail
SHA="${1:?Usage: deploy.sh <full 40-char sha of origin/main>}"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "Give the full 40-character sha, not a branch or short sha."; exit 1; }
HOST="${HK_HOST:-hetzner-eva}"
cd "$(dirname "$0")/.."
git fetch -q origin
git cat-file -e "$SHA^{commit}" || { echo "Unknown sha $SHA"; exit 1; }

if ! ssh -o BatchMode=yes -o ConnectTimeout=8 "$HOST" "test -x /opt/hackathon/activate.sh"; then
  echo "The server is not set up for the hackathon app yet (/opt/hackathon/activate.sh missing)."
  echo "Nothing was changed. Use the no-server fallback: bash scripts/deploy-local-tunnel.sh"
  exit 2
fi

echo "Deploying $(git log -1 --format='%h %s' "$SHA")"
git archive --format=tar.gz -o ../hk-src.tgz "$SHA"
scp -q ../hk-src.tgz "$HOST":/opt/hackathon/src.tgz
rm -f ../hk-src.tgz
ssh -o BatchMode=yes "$HOST" "set -e; cd /opt/hackathon; rm -rf build; mkdir -p build releases; tar xzf src.tgz -C build
docker run --rm -m 1500m -v /opt/hackathon/build:/app -w /app oven/bun:1 sh -c 'bun install --frozen-lockfile >/tmp/i.log 2>&1 || (tail -20 /tmp/i.log; exit 1); bun run build >/tmp/b.log 2>&1 || (tail -30 /tmp/b.log; exit 1)'
rm -rf releases/$SHA; cp -r build/.output releases/$SHA
/opt/hackathon/activate.sh $SHA"
echo "Done. Check: curl -s -o /dev/null -w '%{http_code}' https://hack.178-105-171-46.sslip.io/"
