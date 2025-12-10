#!/usr/bin/env bash
set -euo pipefail

echo "Starting database seed..."

# Load .env
if [[ -f .env ]]; then
  export $(grep -v '^#' .env | xargs)
  echo "Loaded .env"
else
  echo "ERROR: No .env"
  exit 1
fi

# Generate client
echo "Generating Prisma client..."
pnpm --filter @app/shared exec prisma generate

# Run seed from inside @app/shared
echo "Seeding database..."
pnpm --filter @app/shared exec ts-node scripts/seed.ts

echo ""
echo "Seed complete! View with:"
echo "pnpm --filter @app/shared exec prisma studio"
