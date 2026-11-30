#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "Syncing database schema..."
  retries=0
  until ./node_modules/.bin/drizzle-kit push --force; do
    retries=$((retries + 1))
    if [ "$retries" -ge 15 ]; then
      echo "Failed to sync database schema after 15 attempts." >&2
      exit 1
    fi
    echo "Database not ready yet, retrying in 2s..."
    sleep 2
  done
fi

exec ./node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
