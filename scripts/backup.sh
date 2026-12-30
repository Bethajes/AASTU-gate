#!/bin/sh
# Saves the database and photos to ./backups and removes copies older than 14 days.
set -eu
umask 077
cd "$(dirname "$0")/.."
mkdir -p backups
name="backups/$(date +%Y-%m-%d_%H%M%S)"
docker compose exec -T db pg_dump -U aastu -Fc aastu_gate > "$name.dump.part"
docker compose exec -T backend tar -C /app -cz uploads > "$name.photos.tar.gz.part"
mv "$name.dump.part" "$name.dump"
mv "$name.photos.tar.gz.part" "$name.photos.tar.gz"
find backups -type f -mtime +14 \( -name '*.dump' -o -name '*.photos.tar.gz' -o -name '*.part' \) -delete
echo "Saved $name.dump and $name.photos.tar.gz"
