#!/bin/sh
set -e

echo "Syncing PostgreSQL schema..."
npx prisma db push --schema prisma/schema.postgresql.prisma --skip-generate

echo "Seeding AWAAZ demo data if empty..."
npx tsx prisma/seed.ts --if-empty

echo "Starting AWAAZ API server..."
exec node dist/index.js
