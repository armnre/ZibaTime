#!/usr/bin/env bash
# Switch to the previous release:  sudo bash deploy/98-rollback.sh
set -euo pipefail; cd "$(dirname "$0")"; . ./config.sh
CUR=$(readlink -f "$BASE/current"); PREV=$(ls -1d "$BASE"/releases/* | sort | grep -B1 "$CUR" | head -1)
[ "$PREV" != "$CUR" ] || { echo "no older release"; exit 1; }
ln -sfn "$PREV" "$BASE/current"; systemctl restart site-zibatime; echo "now on $PREV"
