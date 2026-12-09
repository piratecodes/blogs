#!/usr/bin/env bash
set -euo pipefail

# AlmaLinux VPS cron runner for scheduled IST blog publishing.
# Add to crontab (`crontab -e`):
# * * * * * /bin/bash /path/to/service/scripts/cron-publish.sh >> /var/log/blog-cron.log 2>&1

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(dirname "$SCRIPT_DIR")"
PORT="${PORT:-3000}"

CRON_SECRET=""
if [ -f "$APP_DIR/.env" ]; then
  CRON_SECRET="$(grep -E '^CRON_SECRET=' "$APP_DIR/.env" | tail -n 1 | cut -d'=' -f2- | tr -d '"' | tr -d "'" || true)"
fi

if [ -n "$CRON_SECRET" ]; then
  curl -fsS -X POST "http://127.0.0.1:${PORT}/api/cron/publish-scheduled" \
    -H "Authorization: Bearer ${CRON_SECRET}"
else
  curl -fsS -X POST "http://127.0.0.1:${PORT}/api/cron/publish-scheduled"
fi
echo ""
