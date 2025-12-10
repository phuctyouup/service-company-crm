#!/bin/bash

# Database Pre-Seed Script
# Run from project root: ./scripts/dbpre-seed.sh

echo "Starting database seed..."

# Load environment variables from root .env file
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
  echo "Loaded environment variables from root .env"
else
  echo "ERROR: No .env file found in root directory"
  exit 1
fi

# Run the Node.js seed script
node scripts/seed.js

echo ""
echo "Seed complete! Run 'npx prisma studio' from packages/shared to view the data."
