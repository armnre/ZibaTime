#!/usr/bin/env bash
# Read-only checks. Aborts if anything would collide with the existing sites.
set -uo pipefail; cd "$(dirname "$0")"; . ./config.sh
ok(){ echo "  ✔ $*"; }; bad(){ echo "  ✘ $*"; FAIL=1; }; FAIL=0
echo "▶ Preflight for $DOMAIN"
ss -ltn "( sport = :$PORT )" | grep -q LISTEN && bad "port $PORT is busy" || ok "port $PORT free"
[ "$($NODE_BIN -v | cut -d. -f1 | tr -d v)" -ge 20 ] && ok "node $($NODE_BIN -v)" || bad "node >= 20 required"
grep -rqs "server_name.*$DOMAIN" /etc/nginx/sites-enabled /etc/nginx/conf.d && [ ! -e /etc/nginx/sites-enabled/$NAME.conf ] && bad "$DOMAIN already used by another nginx site" || ok "domain not claimed by other sites"
sudo -u postgres psql -p $DB_PORT -tAc "select 1" >/dev/null && ok "postgres :$DB_PORT reachable" || bad "postgres :$DB_PORT"
IP=$(getent ahostsv4 $DOMAIN | awk 'NR==1{print $1}'); [ "$IP" = "87.107.40.130" ] && ok "DNS $DOMAIN -> $IP" || echo "  ! DNS $DOMAIN -> ${IP:-none} (needed only for SSL step)"
df -BG / | awk 'NR==2{exit ($4+0<5)}' && ok "disk space" || bad "less than 5G free"
sudo nginx -t >/dev/null 2>&1 && ok "nginx config currently valid" || bad "nginx config already broken — fix before continuing"
[ $FAIL = 0 ] && echo "✅ safe to continue" || { echo "❌ fix the items above"; exit 1; }
