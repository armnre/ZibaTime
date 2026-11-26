#!/usr/bin/env bash
# One-time setup. Touches ONLY zibatime resources. Uses reload (never restart) for nginx.
#   sudo bash deploy/01-setup.sh
set -euo pipefail; cd "$(dirname "$0")"; . ./config.sh
[ "$(id -u)" = 0 ] || { echo "run with sudo"; exit 1; }
bash ./00-preflight.sh

echo "▶ system user $SITE_USER"
id "$SITE_USER" >/dev/null 2>&1 || useradd --system --no-create-home --home-dir "$BASE" --shell /usr/sbin/nologin "$SITE_USER"
mkdir -p "$BASE"/{releases,shared/uploads/stories,backups,logs}
chown -R "$SITE_USER:$SITE_USER" "$BASE"; chmod 750 "$BASE"; chmod 755 "$BASE/shared" "$BASE/shared/uploads"
usermod -aG "$SITE_USER" www-data   # nginx reads /uploads only

echo "▶ database (PG14 :$DB_PORT) — only creates role/db $DB_NAME"
ENV="$BASE/shared/.env"
DB_PASS=""; [ -f "$ENV" ] && DB_PASS=$(sed -n "s#^DATABASE_URL=postgresql://$DB_USER:\([^@]*\)@.*#\1#p" "$ENV")
DB_PASS=${DB_PASS:-$(openssl rand -hex 24)}
sudo -u postgres psql -p $DB_PORT -v ON_ERROR_STOP=1 -q <<SQL
DO \$\$ BEGIN
 IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='$DB_USER') THEN CREATE ROLE $DB_USER LOGIN PASSWORD '$DB_PASS';
 ELSE ALTER ROLE $DB_USER LOGIN PASSWORD '$DB_PASS'; END IF; END \$\$;
SQL
sudo -u postgres psql -p $DB_PORT -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
  || sudo -u postgres createdb -p $DB_PORT -O "$DB_USER" -E UTF8 "$DB_NAME"
sudo -u postgres psql -p $DB_PORT -q -c "REVOKE CONNECT ON DATABASE $DB_NAME FROM PUBLIC;"

echo "▶ env file"
if [ ! -f "$ENV" ]; then cat > "$ENV" <<ENVF
NODE_ENV=production
PORT=$PORT
HOSTNAME=127.0.0.1
TZ=Asia/Tehran
NEXT_TELEMETRY_DISABLED=1
DATABASE_URL=postgresql://$DB_USER:$DB_PASS@127.0.0.1:$DB_PORT/$DB_NAME
NEXT_PUBLIC_SITE_URL=https://$DOMAIN
AUTH_SECRET=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 32)
# SMS: kavenegar | ghasedak (empty = OTP printed in logs only)
SMS_PROVIDER=
SMS_API_KEY=
SMS_SENDER=
# ZarinPal: real merchant id + ZARINPAL_SANDBOX=false to go live
ZARINPAL_MERCHANT_ID=00000000-0000-0000-0000-000000000000
ZARINPAL_SANDBOX=true
PLATFORM_FEE_PERCENT=10
REMINDER_HOURS=3
ENVF
fi
chown "$SITE_USER:$SITE_USER" "$ENV"; chmod 600 "$ENV"

echo "▶ systemd units"
sed -e "s#__BASE__#$BASE#g" -e "s#__USER__#$SITE_USER#g" -e "s#__NODE__#$NODE_BIN#g" -e "s#__PORT__#$PORT#g" site-zibatime.service > /etc/systemd/system/site-zibatime.service
sed -e "s#__BASE__#$BASE#g" -e "s#__USER__#$SITE_USER#g" zibatime-reminders.service > /etc/systemd/system/zibatime-reminders.service
cp zibatime-reminders.timer /etc/systemd/system/
sed -e "s#__BASE__#$BASE#g" -e "s#__USER__#$SITE_USER#g" zibatime-backup.service > /etc/systemd/system/zibatime-backup.service
cp zibatime-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable site-zibatime.service zibatime-reminders.timer zibatime-backup.timer >/dev/null

echo "▶ nginx (HTTP only until SSL is issued)"
sed -e "s#__DOMAIN__#$DOMAIN#g" -e "s#__BASE__#$BASE#g" -e "s#__PORT__#$PORT#g" -e "s#__ACME__#$ACME_ROOT#g" nginx-http.conf > /etc/nginx/sites-available/$NAME.conf
ln -sfn /etc/nginx/sites-available/$NAME.conf /etc/nginx/sites-enabled/$NAME.conf
if nginx -t; then systemctl reload nginx; else rm -f /etc/nginx/sites-enabled/$NAME.conf; echo "nginx test failed — removed, other sites untouched"; exit 1; fi
echo "✅ setup done. Next: sudo SEED=1 bash deploy/02-deploy.sh"
