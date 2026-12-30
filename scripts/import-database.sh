#!/bin/sh
# Copies all data from another PostgreSQL database, such as Neon, into this
# server. Replaces ALL current data. The other database is only read.
set -eu
cd "$(dirname "$0")/.."
printf 'Paste the old database address (postgresql://...): '
read -r OLD_DATABASE_URL
export OLD_DATABASE_URL
printf 'This replaces all data on this server. Type yes to continue: '
read -r answer
[ "$answer" = yes ] || { echo "Cancelled."; exit 1; }
docker compose up -d --wait db
docker compose exec -T -e OLD_DATABASE_URL db sh -c \
  'pg_dump "$OLD_DATABASE_URL" -Fc --schema=public --no-owner --no-acl -f /tmp/import.dump'
docker compose stop web backend
docker compose exec -T db sh -c \
  'pg_restore -U aastu -d aastu_gate --clean --if-exists --no-owner --single-transaction /tmp/import.dump && rm /tmp/import.dump'
docker compose up -d
echo "Import finished. Sign in with the admin and guard passwords from the old system."
