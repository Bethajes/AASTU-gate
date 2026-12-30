#!/bin/sh
# Creates .env with random passwords. Never overwrites an existing one.
set -eu
cd "$(dirname "$0")"
if [ -e .env ]; then
  echo ".env already exists, nothing changed."
  exit 0
fi
umask 077
random() { head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; }
sed -e "s/^DB_PASSWORD=.*/DB_PASSWORD=$(random 24)/" \
    -e "s/^JWT_SECRET=.*/JWT_SECRET=$(random 32)/" \
    -e "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$(random 8)/" \
    -e "s/^GUARD_PASSWORD=.*/GUARD_PASSWORD=$(random 8)/" \
    .env.example > .env
mkdir -p certs backups
echo "Created .env. Next, open it and fill in SITE_DOMAIN, SITE_TLS and the SMTP lines."
