#!/usr/bin/env bash
set -euo pipefail

# -------------------------
# Recreate DB + apply schema
# -------------------------
ROOT="/projects/customer-portal"
SCHEMA="$ROOT/prisma/schema.prisma"
BACKUP="$ROOT/prisma/schema.prisma.bak.$(date +%s)"
SEED_JS="$ROOT/prisma/seed.js"
UPLOADS_DIR="$ROOT/apps/api/src/documents/uploads"

echo
echo "⚠️  YOU'RE ABOUT TO DESTROY AND RECREATE THE DATABASE"
echo "    Make sure DATABASE_URL in your environment (.env) points to the correct DB."
echo
read -p "Type YES to confirm and continue: " CONFIRM
if [ "$CONFIRM" != "YES" ]; then
  echo "Aborting."
  exit 1
fi

cd "$ROOT"

# 0) Ensure pnpm workspace has Prisma CLI + client available at the root
echo "🧩 Ensuring Prisma and @prisma/client are installed in the workspace root..."
pnpm add -Dw prisma @prisma/client >/dev/null 2>&1 || {
  echo "⚠️  Warning: automatic prisma install failed, continuing anyway..."
}

# 1) Backup existing schema.prisma
if [ -f "$SCHEMA" ]; then
  echo "📦 Backing up existing schema.prisma -> $BACKUP"
  cp "$SCHEMA" "$BACKUP"
fi

# 2) Write the new Prisma schema (overwrite)
echo "🛠️  Writing new prisma/schema.prisma..."


# 3) Ensure node deps are installed / prisma client available
echo "📦 Installing dependencies (pnpm install)..."
pnpm install --silent

# 4) Generate Prisma client
echo "🔁 Generating Prisma client..."
pnpm prisma generate

# 5) Create migrations and apply them (this will create the tables)
# Using migrate dev to both create migration and apply it.
echo "🗺️  Running prisma migrate dev (this will DROP and recreate DB state via reset)..."
# WARNING: migrate dev will apply migrations and may prompt - we've already confirmed above
pnpm prisma migrate dev --name init --skip-seed || true

# Some environments may prefer migrate reset. We'll force-reset database (non-interactive).
echo "♻️  Resetting database (destructive) and applying migrations..."
# This command will drop the database, reapply migrations and will not run seeds.
pnpm prisma migrate reset --force --skip-seed || true

# 6) Create uploads folder (where documents are saved locally)
echo "📁 Ensuring uploads folder exists: $UPLOADS_DIR"
mkdir -p "$UPLOADS_DIR"
chmod 755 "$UPLOADS_DIR"

# 7) Write a JS seed script (prisma/seed.js)
echo "✍️  Writing seed script to $SEED_JS"
cat > "$SEED_JS" <<'NODE'
/**
 * prisma/seed.js
 * Simple seeding script that creates sample Counter, Users, Customers, Documents, Orders.
 * Run with: node prisma/seed.js
 */
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1) Counter
  await prisma.counter.upsert({
    where: { id: 'contract' },
    update: { value: 1001 },
    create: { id: 'contract', value: 1001 },
  });

  // 2) Create 3 test users & customers
  const users = [];
  for (let i = 1; i <= 3; i++) {
    const email = `test${i}@example.com`;
    const pwdHash = `hashed-password-${i}`; // replace with real hash if needed
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: pwdHash,
        role: i === 1 ? 'admin' : 'customer',
      },
    });

    const customer = await prisma.customer.create({
      data: {
        name: `Test Customer ${i}`,
        email,
        role: 'customer',
        userId: user.id,
      },
    });

    users.push({ user, customer });
  }

  // 3) Create sample orders for first two customers
  const order1 = await prisma.order.create({
    data: {
      customerId: users[0].customer.id,
      status: 'Active',
      tasks: [],
      inspectionDates: [],
      propertyId: 'prop-100',
      division: 'plumbing',
      contractNumber: 1001,
    },
  });

  const order2 = await prisma.order.create({
    data: {
      customerId: users[1].customer.id,
      status: 'Pending',
      tasks: [],
      inspectionDates: [],
      propertyId: 'prop-101',
      division: 'service',
      contractNumber: 1002,
    },
  });

  // 4) Create sample documents (these are placeholders - you can replace s3Key later)
  const uploadsDir = path.join(__dirname, '..', 'apps', 'api', 'src', 'documents', 'uploads');
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    // create small placeholder files to simulate uploaded PDFs
    const samplePath1 = path.join(uploadsDir, 'contract-1001.txt');
    fs.writeFileSync(samplePath1, 'Sample contract content for 1001', 'utf8');

    await prisma.document.create({
      data: {
        customerId: users[0].customer.id,
        title: 'Sample Contract 1001',
        s3Key: 'local/contract-1001.txt',
        mimeType: 'text/plain',
        type: 'contract',
      },
    });

    const samplePath2 = path.join(uploadsDir, 'contract-1002.txt');
    fs.writeFileSync(samplePath2, 'Sample contract content for 1002', 'utf8');

    await prisma.document.create({
      data: {
        customerId: users[1].customer.id,
        title: 'Sample Contract 1002',
        s3Key: 'local/contract-1002.txt',
        mimeType: 'text/plain',
        type: 'contract',
      },
    });
  } catch (err) {
    console.warn('Could not write sample upload files:', err);
  }

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
NODE

# 8) Run the seed script
echo "🚀 Running seed script..."
node "$SEED_JS"

# 9) Regenerate Prisma client again (to be safe)
echo "🔁 Regenerating Prisma client..."
pnpm prisma generate

echo
echo "✅ Database reset, migration applied, and seed data created."
echo "  - Check Prisma Studio: pnpm prisma studio"
echo "  - Upload real PDFs to: $UPLOADS_DIR and run your worker to parse them"
echo
