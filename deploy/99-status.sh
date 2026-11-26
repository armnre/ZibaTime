#!/usr/bin/env bash
cd "$(dirname "$0")"; . ./config.sh
systemctl --no-pager status site-zibatime | head -12
systemctl list-timers --no-pager | grep zibatime
echo -n "health: "; curl -s "http://127.0.0.1:$PORT/api/health"; echo
curl -sI "https://$DOMAIN" | head -1
echo "current -> $(readlink -f $BASE/current)"
journalctl -u site-zibatime -n 15 --no-pager
