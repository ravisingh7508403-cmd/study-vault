#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"
echo "Starting StudyVault on http://${HOST}:${PORT} ..."
exec node server.js
