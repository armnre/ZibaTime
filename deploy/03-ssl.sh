#!/usr/bin/env bash
# Issue a cert via webroot (certbot does NOT edit nginx files), then switch to the HTTPS config.
#   sudo EMAIL=you@mail.com bash deploy/03-ssl.sh
set -euo pipefail; cd "$(dirname "$0")"; . ./config.sh
certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" -d "www.$DOMAIN" \
  --non-interactive --agree-tos -m "${EMAIL:?set EMAIL}" --keep-until-expiring \
  --deploy-hook "systemctl reload nginx"
F=/etc/nginx/sites-available/$NAME.conf; cp "$F" "$F.bak"
sed -e "s#__DOMAIN__#$DOMAIN#g" -e "s#__BASE__#$BASE#g" -e "s#__PORT__#$PORT#g" -e "s#__ACME__#$ACME_ROOT#g" nginx-https.conf > "$F"
if nginx -t; then systemctl reload nginx; echo "✅ https://$DOMAIN"; else cp "$F.bak" "$F"; nginx -t && systemctl reload nginx; echo "❌ reverted to HTTP config"; exit 1; fi
