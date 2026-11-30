#!/bin/bash
# Deploys hadiana.com. Installed on the server as /root/deploy-krishi.sh.
#
#   deploy-krishi.sh            deploy the latest main
#   deploy-krishi.sh <sha>      deploy that commit (must be on main) — what GitHub Actions sends
#
# GitHub Actions connects with a key that can only run this script (forced
# command in /root/.ssh/authorized_keys); the commit arrives in
# SSH_ORIGINAL_COMMAND. If the build or the health check fails, the previous
# version is rebuilt and restarted, and the script exits non-zero.
set -euo pipefail

APP_DIR=/var/www/krishi
WEB_DIR=$APP_DIR/web
HEALTH_URL=http://127.0.0.1:3000/en
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
export NODE_OPTIONS=--max-old-space-size=1536
export NEXT_TELEMETRY_DISABLED=1

# One deploy at a time.
exec 9>/var/lock/deploy-krishi.lock
if ! flock -w 900 9; then echo "Another deploy is still running" >&2; exit 1; fi

target="${1:-${SSH_ORIGINAL_COMMAND:-}}"
target="${target//[[:space:]]/}"
if [[ -n "$target" && ! "$target" =~ ^[0-9a-f]{7,40}$ ]]; then
  echo "Refusing: '$target' is not a commit id" >&2; exit 2
fi

log() { echo "[deploy $(date -u +%H:%M:%S)] $*"; }

build_and_start() {
  cd "$WEB_DIR"
  yarn install --frozen-lockfile --non-interactive --silent
  yarn build
  pm2 restart krishi --update-env >/dev/null
}

healthy() {
  for _ in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" || true)
    [[ "$code" == "200" ]] && return 0
    sleep 2
  done
  return 1
}

cd "$APP_DIR"
prev=$(git rev-parse HEAD)
git fetch --quiet origin main
if [[ -z "$target" ]]; then
  target=$(git rev-parse origin/main)
else
  target=$(git rev-parse --verify --quiet "$target^{commit}") || { echo "Unknown commit" >&2; exit 2; }
  git merge-base --is-ancestor "$target" origin/main || { echo "Refusing: commit is not on main" >&2; exit 2; }
fi

if [[ "$target" == "$prev" ]]; then
  log "Already on $(git log --oneline -1)"
  healthy && exit 0
  log "Running version is unhealthy; rebuilding it"
fi

log "Deploying $(git log --oneline -1 "$target") (was ${prev:0:7})"
git checkout --quiet --force --detach "$target"

if build_and_start && healthy; then
  log "Deployed $(git log --oneline -1)"
  exit 0
fi

log "FAILED — rolling back to ${prev:0:7}"
git checkout --quiet --force --detach "$prev"
if build_and_start && healthy; then
  log "Rolled back to $(git log --oneline -1)"
else
  log "Rollback also failed — check 'pm2 logs krishi'"
fi
exit 1
