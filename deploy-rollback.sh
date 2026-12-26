#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"
DATA_DIR="${DATA_DIR:-$(pwd)/data}"
DB_FILE="${DATA_DIR}/study-vault.db"
DB_BACKUP="${DATA_DIR}/study-vault.db.bak"
LAST_GOOD_FILE=".last-good-commit"
HEALTH_URL="http://127.0.0.1:${PORT}/api/health"
HEALTH_TIMEOUT_SEC="${HEALTH_TIMEOUT_SEC:-15}"

log() {
  echo "[deploy-rollback] $*"
}

backup_db() {
  if [ -f "$DB_FILE" ]; then
    cp -f "$DB_FILE" "$DB_BACKUP"
    log "Backed up database to $DB_BACKUP"
  fi
}

restore_db() {
  if [ -f "$DB_BACKUP" ]; then
    cp -f "$DB_BACKUP" "$DB_FILE"
    rm -f "${DB_FILE}-wal" "${DB_FILE}-shm"
    log "Restored database from $DB_BACKUP"
  fi
}

run_smoke_checks() {
  node --check server.js &&
  node --check db.js &&
  node --check ai-teacher.js &&
  node --check redis-cache.js &&
  node --check public/app.js &&
  node -e "require('./db'); const c = require('./redis-cache'); c.close();"
}

verify_server_health() {
  local pid="$1"
  local i=0
  while [ "$i" -lt "$HEALTH_TIMEOUT_SEC" ]; do
    if ! kill -0 "$pid" 2>/dev/null; then
      log "ERROR: Server process $pid exited prematurely"
      return 1
    fi
    if node -e "fetch('${HEALTH_URL}').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { if (!d.ok) process.exit(1); }).catch(() => process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 1
    i=$((i + 1))
  done
  log "ERROR: Health check timed out after ${HEALTH_TIMEOUT_SEC}s"
  return 1
}

rollback_to_last_good() {
  if [ ! -f "$LAST_GOOD_FILE" ]; then
    log "CRITICAL: No $LAST_GOOD_FILE found; cannot auto-rollback"
    return 1
  fi
  local good_commit
  good_commit="$(cat "$LAST_GOOD_FILE" | tr -d '[:space:]')"
  if [ -z "$good_commit" ]; then
    log "CRITICAL: $LAST_GOOD_FILE is empty; cannot auto-rollback"
    return 1
  fi
  log "Rolling back to last known good commit: $good_commit"
  git reset --hard "$good_commit"
  restore_db
}

CURRENT_COMMIT="$(git rev-parse HEAD 2>/dev/null || echo 'unknown')"
if [ ! -f "$LAST_GOOD_FILE" ] && [ "$CURRENT_COMMIT" != "unknown" ]; then
  echo "$CURRENT_COMMIT" > "$LAST_GOOD_FILE"
fi

node supabase-sync.js --restore || true
backup_db

if ! run_smoke_checks; then
  log "Smoke check failed on $CURRENT_COMMIT!"
  rollback_to_last_good
  run_smoke_checks
  log "Rollback smoke checks passed; starting restored version..."
  exec node server.js
fi

node server.js &
SERVER_PID=$!

if verify_server_health "$SERVER_PID"; then
  if [ "$CURRENT_COMMIT" != "unknown" ]; then
    echo "$CURRENT_COMMIT" > "$LAST_GOOD_FILE"
  fi
  log "Health check passed for $CURRENT_COMMIT (PID $SERVER_PID). Marked as last-good-commit."
  if [ "${ROLLBACK_CHECK_ONLY:-0}" = "1" ]; then
    kill -TERM "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    exit 0
  fi
  wait "$SERVER_PID"
else
  log "New update $CURRENT_COMMIT failed health check! Initiating auto-rollback..."
  kill -TERM "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
  rollback_to_last_good
  if [ "${ROLLBACK_CHECK_ONLY:-0}" = "1" ]; then
    run_smoke_checks
    exit 2
  fi
  exec node server.js
fi
