#!/bin/bash
# Database Pre-Seed Script
# Run from project root: ./scripts/dbpre-seed.sh

set -e  # Exit on error

# Load environment variables from root .env file
if [ -f .env ]; then
  set -a  # automatically export all variables
  source <(grep -v '^#' .env | grep -v '^$' | sed 's/\r$//')
  set +a
  echo "✓ Loaded environment variables from root .env"
else
  echo "ERROR: No .env file found in root directory"
  exit 1
fi

# Run the Node.js seed script
echo "Running seed script..."
node scripts/seed.js

echo ""
echo "✓ Seed complete! Run 'pnpm db:studio' to view the data."
