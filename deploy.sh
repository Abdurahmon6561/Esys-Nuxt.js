#!/usr/bin/env bash
# Deploy script for esys.pro (Nuxt frontend) and admin.esys.pro (Laravel admin).
# Usage: ./deploy.sh frontend|admin|all|rollback-frontend
# Output is intentionally quiet — only errors and a final status line per target.
set -euo pipefail

# The server address lives in .deploy.env (gitignored): this repo is public
# and the origin IP must stay hidden behind Cloudflare.
#   DEPLOY_SERVER=user@host
DEPLOY_ENV="$(dirname "$0")/.deploy.env"
[ -f "$DEPLOY_ENV" ] && source "$DEPLOY_ENV"
SERVER="${DEPLOY_SERVER:?set DEPLOY_SERVER in .deploy.env (see deploy.sh header)}"
FRONT_DIR="/var/www/esys.pro"
ADMIN_DIR="/var/www/admin.esys.pro"
PM2_APP="esys-app"
# Пользователь php-fpm/nginx. Сверить: grep -E '^user' /etc/php/8.4/fpm/pool.d/*.conf
WEB_USER="www-data"
LOG="/tmp/deploy-$(date +%s).log"

usage() {
  echo "Usage: $0 frontend|admin|all|rollback-frontend"
  exit 1
}

# Unit tests + live smoke (real mailto: links, no Cloudflare /cdn-cgi/l/email-protection).
# SKIP_SMOKE=1 skips the live pre-check when the deploy itself is meant to fix prod.
preflight_frontend() {
  echo "→ frontend: tests + live smoke"
  npm test >>"$LOG" 2>&1 || { echo "✗ npm test failed — see $LOG"; exit 1; }
  if [ "${SKIP_SMOKE:-}" = "1" ]; then
    echo "  live smoke skipped (SKIP_SMOKE=1)"
  else
    npm run -s smoke || { echo "✗ live smoke failed before deploy (SKIP_SMOKE=1 to deploy a fix anyway)"; exit 1; }
  fi
}

postcheck_frontend() {
  npm run -s smoke || { echo "✗ live smoke failed after deploy"; exit 1; }
}

deploy_frontend() {
  preflight_frontend
  echo "→ frontend: pull + build + release + pm2 reload ($FRONT_DIR)"
  ssh "$SERVER" bash -s >>"$LOG" 2>&1 <<EOF
set -euo pipefail
umask 022
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && source "\$NVM_DIR/nvm.sh"
export PATH="\$PATH:/usr/local/bin"

cd $FRONT_DIR
git pull --ff-only
npm ci --silent --no-audit --no-fund
# Builds into the repo's .output. The app runs from a copy under releases/,
# so neither npm ci nor the build can break the live workers (until
# 2026-12-06 they crashed on deleted chunks for the whole build).
npm run build

REL="releases/\$(date +%Y%m%d-%H%M%S)-\$(git rev-parse --short HEAD)"
mkdir -p "\$REL"
cp -a .output "\$REL/.output"
# Each release has its own .output/cache (storage paths are cwd-relative),
# so no stale i18n/swr entries cross releases.
rm -rf "\$REL/.output/cache" "\$REL/.output/sitemap-cache"
ln -sfn "\$REL" current.next && mv -Tf current.next current

cat > ecosystem.config.cjs <<'ECO'
module.exports = {
  apps: [
    {
      name: "$PM2_APP",
      exec_mode: "cluster",
      instances: "max",
      cwd: "$FRONT_DIR/current",
      script: "$FRONT_DIR/current/.output/server/index.mjs",
      listen_timeout: 15000,
      kill_timeout: 8000,
      env: { NITRO_PORT: 3001, PORT: 3001, NODE_ENV: "production" },
    },
  ],
};
ECO

if pm2 describe $PM2_APP 2>/dev/null | grep -q "script path.*$FRONT_DIR/current/"; then
  # Graceful: one worker at a time, each new one listening before the next stops.
  pm2 reload ecosystem.config.cjs --update-env
else
  # One-time switch from the in-place layout (a few seconds of restart).
  pm2 delete $PM2_APP > /dev/null 2>&1 || true
  pm2 start ecosystem.config.cjs
  SWITCHED=1
fi
pm2 save

for i in \$(seq 1 30); do
  curl -sf -o /dev/null http://127.0.0.1:3001/ && break
  sleep 1
done
# After a full restart nginx keeps the upstream out for fail_timeout (10s).
[ -n "\${SWITCHED:-}" ] && sleep 10

# Keep the 5 newest releases for rollback.
ls -1dt releases/*/ | tail -n +6 | xargs -r rm -rf
EOF
  echo "✓ frontend deployed"
  postcheck_frontend
}

# Switch current back to the previous release and reload (no rebuild).
rollback_frontend() {
  echo "→ frontend: rollback to previous release"
  ssh "$SERVER" bash -s >>"$LOG" 2>&1 <<EOF
set -euo pipefail
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && source "\$NVM_DIR/nvm.sh"
cd $FRONT_DIR
CUR="\$(readlink current)"
PREV="\$(ls -1dt releases/*/ | sed 's#/\$##' | grep -vx "\$CUR" | head -1)"
[ -n "\$PREV" ] || { echo "no previous release"; exit 1; }
ln -sfn "\$PREV" current.next && mv -Tf current.next current
pm2 reload ecosystem.config.cjs --update-env
echo "rolled back: \$CUR -> \$PREV"
EOF
  echo "✓ frontend rolled back"
  postcheck_frontend
}

deploy_admin() {
  echo "→ admin: pull + composer + vite + artisan ($ADMIN_DIR)"
  ssh "$SERVER" bash -s >>"$LOG" 2>&1 <<EOF
set -euo pipefail
umask 022
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && source "\$NVM_DIR/nvm.sh"
export PATH="\$PATH:/usr/local/bin"

cd $ADMIN_DIR
# The tree is chowned to $WEB_USER below; git (run as root) refuses such a repo without this
git config --global --get-all safe.directory | grep -qx "$ADMIN_DIR" || git config --global --add safe.directory "$ADMIN_DIR"
git pull --ff-only
composer install --no-dev --optimize-autoloader --no-interaction --quiet
npm ci --silent --no-audit --no-fund
npm run build
php artisan migrate --force
# Only compiled caches. optimize:clear would also run cache:clear and wipe
# storage/framework/cache/data under live requests (file_put_contents race).
# If a deploy changes the shape of cached values, clear those keys explicitly.
php artisan config:clear --quiet
php artisan route:clear --quiet
php artisan view:clear --quiet
php artisan event:clear --quiet
php artisan optimize --quiet
# Деплой идёт под root: без этого www-data не прочитает перезаписанные файлы
chown -R $WEB_USER:$WEB_USER .
chmod -R u=rwX,g=rX,o= .
chmod -R ug=rwX,o= storage bootstrap/cache
[ -f .env ] && chmod 640 .env
# ssh отвергает ключ dev-раннера с правами шире 600 (docs/dev-runner-setup.md §6).
# find, не glob: chmod 600 на каталог (keys) срезает бит x и ломает mkdir в DevRepos::issueDeployKey
[ -d storage/app/dev-runner ] && find storage/app/dev-runner -type d -exec chmod 700 {} + && find storage/app/dev-runner -type f -exec chmod 600 {} +

# demo deploy platform queue worker (systemd unit admin-esys-queue): graceful restart on new code
sudo -u $WEB_USER php artisan queue:restart --quiet
# realtime websocket server (systemd unit admin-esys-reverb, optional): restart on new code
sudo -u $WEB_USER php artisan reverb:restart --quiet
EOF
  echo "✓ admin deployed"
}

on_fail() {
  echo "✗ deploy failed — last 30 log lines:"
  tail -30 "$LOG" 2>/dev/null || true
  exit 1
}
trap on_fail ERR

case "${1:-}" in
  frontend) deploy_frontend ;;
  admin)    deploy_admin ;;
  all)      deploy_frontend; deploy_admin ;;
  rollback-frontend) rollback_frontend ;;
  *)        usage ;;
esac

echo "log: $LOG"
