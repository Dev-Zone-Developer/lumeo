#!/usr/bin/env bash
# Backs up PouchDB data and uploaded files.
#
#   database/  -> dated .tar.gz   (app is stopped for a few seconds so LevelDB files are consistent)
#   uploads/   -> incremental rsync mirror (videos are immutable files, so this is safe while the app runs)
#
# Usage:  STORAGE_DIR=/var/lib/lumeo BACKUP_DIR=/var/backups/lumeo ./scripts/backup.sh
# Cron:   30 3 * * *  STORAGE_DIR=/var/lib/lumeo /srv/lumeo/scripts/backup.sh >> /var/log/lumeo-backup.log 2>&1
set -euo pipefail

STORAGE_DIR="${STORAGE_DIR:-$(cd "$(dirname "$0")/.." && pwd)/storage}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/lumeo}"
KEEP_DAYS="${KEEP_DAYS:-14}"          # how long dated database archives are kept
PM2_APP="${PM2_APP:-lumeo}"           # set to "" if you don't use PM2
MIRROR_DELETE="${MIRROR_DELETE:-false}" # true = remove files from the mirror when deleted from the site

[ -d "$STORAGE_DIR/database" ] || { echo "No database directory at $STORAGE_DIR/database" >&2; exit 1; }
mkdir -p "$BACKUP_DIR/database" "$BACKUP_DIR/uploads-mirror"
stamp="$(date +%Y-%m-%d-%H%M%S)"

restart=0
if [ -n "$PM2_APP" ] && command -v pm2 >/dev/null 2>&1 && pm2 describe "$PM2_APP" >/dev/null 2>&1; then
  pm2 stop "$PM2_APP" >/dev/null
  restart=1
fi
trap '[ "$restart" = 1 ] && pm2 start "$PM2_APP" >/dev/null || true' EXIT

echo "[$stamp] archiving database"
tar -czf "$BACKUP_DIR/database/database-$stamp.tar.gz" -C "$STORAGE_DIR" database

# Bring the site back up before the (potentially slow) file sync.
if [ "$restart" = 1 ]; then pm2 start "$PM2_APP" >/dev/null; restart=0; fi

echo "[$stamp] syncing uploads"
rsync_args=(-a)
[ "$MIRROR_DELETE" = "true" ] && rsync_args+=(--delete)
rsync "${rsync_args[@]}" --exclude 'temp/' "$STORAGE_DIR/uploads/" "$BACKUP_DIR/uploads-mirror/"

find "$BACKUP_DIR/database" -name 'database-*.tar.gz' -mtime +"$KEEP_DAYS" -delete
echo "[$stamp] done -> $BACKUP_DIR"
