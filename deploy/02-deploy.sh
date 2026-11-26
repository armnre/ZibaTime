#!/usr/bin/env bash
# Build a new release next to the live one, switch only if healthy, else roll back.
#   sudo bash deploy/02-deploy.sh        (first time: sudo SEED=1 bash deploy/02-deploy.sh)
set -euo pipefail; cd "$(dirname "$0")"; . ./config.sh
[ "$(id -u)" = 0 ] || { echo "run with sudo"; exit 1; }
SEED="${SEED:-0}"; TS=$(date +%Y%m%d-%H%M%S); REL="$BASE/releases/$TS"
as(){ sudo -u "$SITE_USER" -H env HOME="$BASE" PATH="/usr/local/bin:/usr/bin:/bin" "$@"; }
envrun(){ as bash -c "set -a; . $BASE/shared/.env; set +a; cd $REL; $*"; }

echo "▶ release $TS"
as git clone -q --depth 1 -b "$BRANCH" "$REPO" "$REL"
as ln -sfn "$BASE/shared/.env" "$REL/.env"
as rm -rf "$REL/public/uploads"; as ln -sfn "$BASE/shared/uploads" "$REL/public/uploads"
echo "▶ npm install"; envrun "NODE_ENV=development npm install --include=dev --no-audit --no-fund --loglevel=error"
echo "▶ assets"; as mkdir -p "$BASE/shared/assets-cache"; envrun "node deploy/build-assets.mjs $BASE/shared/assets-cache"
# Unit tests run in CI/dev; on the server only when RUN_TESTS=1 (vitest needs Node >= 20.19)
if [ "${RUN_TESTS:-0}" = 1 ]; then echo "▶ tests"; envrun "npx --no-install vitest run"; fi
echo "▶ schema";  envrun "npx --no-install drizzle-kit push --config drizzle.config.ts --force"
[ "$SEED" = 1 ] && { echo "▶ seed"; envrun "npm run seed"; }
echo "▶ build";   envrun "NODE_OPTIONS=--max-old-space-size=2048 npx --no-install next build"

PREV=$(readlink -f "$BASE/current" 2>/dev/null || true)
ln -sfn "$REL" "$BASE/current"; chown -h "$SITE_USER:$SITE_USER" "$BASE/current"
systemctl restart site-zibatime.service      # only this app's service
for i in $(seq 1 30); do curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null && break; sleep 2; done
if curl -fs "http://127.0.0.1:$PORT/api/health" >/dev/null; then
  echo "✅ live: $TS"
  ls -1dt "$BASE"/releases/* | tail -n +$((KEEP_RELEASES+1)) | xargs -r rm -rf
else
  echo "❌ health check failed"; journalctl -u site-zibatime -n 40 --no-pager
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then ln -sfn "$PREV" "$BASE/current"; systemctl restart site-zibatime; echo "↩ rolled back to $PREV"; fi
  exit 1
fi
