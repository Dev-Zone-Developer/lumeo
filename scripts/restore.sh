#!/usr/bin/env bash
# Restores a backup made by backup.sh.
#
# Usage:  ./scripts/restore.sh /var/backups/lumeo/database/database-2026-12-01-033000.tar.gz [/var/backups/lumeo/uploads-mirror]
# The current database is moved aside (database.before-restore-<time>), never deleted.
set -euo pipefail

DB_ARCHIVE="${1:?Usage: restore.sh <database-archive.tar.gz> [uploads-mirror-dir]}"
UPLOADS_SRC="${2:-}"
STORAGE_DIR="${STORAGE_DIR:-$(cd "$(dirname "$0")/.." && pwd)/storage}"
PM2_APP="${PM2_APP:-lumeo}"
stamp="$(date +%Y%m%d-%H%M%S)"

[ -f "$DB_ARCHIVE" ] || { echo "Archive not found: $DB_ARCHIVE" >&2; exit 1; }
# (no `grep -q` here: with pipefail it can kill tar early and report a false failure)
tar -tzf "$DB_ARCHIVE" | grep '^database/' >/dev/null || { echo "That archive doesn't contain a database/ folder." >&2; exit 1; }

restart=0
if [ -n "$PM2_APP" ] && command -v pm2 >/dev/null 2>&1 && pm2 describe "$PM2_APP" >/dev/null 2>&1; then
  pm2 stop "$PM2_APP" >/dev/null; restart=1
fi

mkdir -p "$STORAGE_DIR"
[ -d "$STORAGE_DIR/database" ] && mv "$STORAGE_DIR/database" "$STORAGE_DIR/database.before-restore-$stamp"
tar -xzf "$DB_ARCHIVE" -C "$STORAGE_DIR"
echo "Database restored from $DB_ARCHIVE"

if [ -n "$UPLOADS_SRC" ]; then
  mkdir -p "$STORAGE_DIR/uploads"
  rsync -a "$UPLOADS_SRC/" "$STORAGE_DIR/uploads/"
  echo "Uploads restored from $UPLOADS_SRC"
fi

[ "$restart" = 1 ] && pm2 start "$PM2_APP" >/dev/null && echo "App restarted"
echo "Old database kept at: $STORAGE_DIR/database.before-restore-$stamp"
