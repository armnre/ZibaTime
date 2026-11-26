# ZibaTime — settings matched to paramisserver (Ubuntu 22.04, nginx 1.18, PG14 :5432, Node 20 in /usr/local/bin)
# Follows the server's existing layout: /srv/sites/<name>/{releases,current,shared} + systemd "site-<name>"
DOMAIN="zibatime.com"
NAME="zibatime"
SITE_USER="site-zibatime"
BASE="/srv/sites/$NAME"
REPO="${REPO:-https://github.com/armnre/ZibaTime.git}"
BRANCH="${BRANCH:-main}"
DB_NAME="zibatime"; DB_USER="zibatime"; DB_PORT=5432   # PG14 cluster (5433 belongs to kharidamn — not touched)
PORT=3103                                            # used: 3101 pinum, 3102 paramistech, 3201 kharidamn
NODE_BIN="/usr/local/bin/node"; NPM_BIN="/usr/local/bin/npm"
ACME_ROOT="/var/www/html"                            # same webroot the other sites use for certbot
KEEP_RELEASES=4
