#!/bin/sh
# Replaces ALL current data with a backup.
# Usage: scripts/restore.sh backups/2027-01-31_020000
set -eu
cd "$(dirname "$0")/.."
name="${1:?Usage: scripts/restore.sh backups/DATE_TIME}"
[ -s "$name.dump" ] && [ -s "$name.photos.tar.gz" ] || { echo "Backup $name not found."; exit 1; }
printf 'This replaces all current data with %s. Type yes to continue: ' "$name"
read -r answer
[ "$answer" = yes ] || { echo "Cancelled."; exit 1; }
docker compose stop web backend
docker compose exec -T db pg_restore -U aastu -d aastu_gate --clean --if-exists --no-owner --single-transaction < "$name.dump"
docker compose up -d
docker compose exec -T backend tar -C /app -xz < "$name.photos.tar.gz"
echo "Restored $name."
