#!/usr/bin/env bash
# --------------------------------------------------------------
# Database Pre-Seed Script (Bash + ts-node inline)
# Run: ./scripts/seed.sh
# --------------------------------------------------------------

set -euo pipefail

echo "Starting database seed..."

# Load .env
if [[ -f .env ]]; then
  export $(grep -v '^#' .env | xargs)
  echo "Loaded environment variables from root .env"
else
  echo "ERROR: No .env file found in root directory"
  exit 1
fi

# Generate Prisma client
echo "Generating Prisma client..."
npx prisma generate --schema=packages/shared/prisma/schema.prisma

# Run seed logic via ts-node (inline TypeScript)
echo "Seeding database..."
npx ts-node <<'TS_EOF'
import { PrismaClient } from '@app/shared/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing data...');

  await prisma.chatLog.deleteMany();
  await prisma.intent.deleteMany();
  await prisma.knowledgeChunk.deleteMany();
  await prisma.customerChecklist.deleteMany();
  await prisma.checklistTemplate.deleteMany();
  await prisma.document.deleteMany();
  await prisma.order.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  console.log('Creating users and customers...');
  const users = [
    { email: 'hiccks@gmail.com', name: 'Phil User1', phone: '714-555-5555', address: '123 Main St, Westminster, CA 92683' },
    { email: 'phuctyouup@gmail.com', name: 'Phil User2', phone: '714-555-1212', address: '124 Main St, Westminster, CA 92683' },
    { email: 'hiccks@live.com', name: 'Phil User3', phone: '949-555-1212', address: '125 Main St, Westminster, CA 92683' },
    { email: 'philhicks@aol.com', name: 'Phil User4', phone: '909-555-1212', address: '126 Main St, Westminster, CA 92683' },
    { email: 'philiphicks@aol.com', name: 'Phil User5', phone: '213-555-1212', address: '127 Main St, Westminster, CA 92683' },
  ];

  for (let i = 0; i < users.length; i++) {
    const u = users[i];

    const user = await prisma.user.create({
      data: {
        email: u.email,
        passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz123456',
        role: 'customer',
      },
    });

    const customer = await prisma.customer.create({
      data: {
        name: u.name,
        email: u.email,
        role: 'customer',
        userId: user.id,
        workHistory: {
          address: u.address,
          phone: u.phone,
          projectType: 'Solar Installation',
          startDate: new Date().toISOString(),
        },
      },
    });

    console.log('Created user:', u.name);

    // Documents
    const docs = await Promise.all([
      prisma.document.create({ data: { customerId: customer.id, title: 'Solar Installation Contract', s3Key: `contracts/${customer.id}/contract_001.pdf`, mimeType: 'application/pdf', type: 'contract' } }),
      prisma.document.create({ data: { customerId: customer.id, title: 'Deposit Receipt', s3Key: `receipts/${customer.id}/receipt_001.pdf`, mimeType: 'application/pdf', type: 'receipt' } }),
      prisma.document.create({ data: { customerId: customer.id, title: 'Project Specifications', s3Key: `specs/${customer.id}/specs_001.pdf`, mimeType: 'application/pdf', type: 'specification' } }),
    ]);

    console.log('Created 3 documents for', u.name);

    // Knowledge Chunks
    const chunks = [
      `Solar installation contract for ${u.name} at ${u.address}. Total system size: 8.5kW. Installation date scheduled for next month. Total cost: $25,000 with 10% deposit paid.`,
      `Customer ${u.name} has paid the 10% deposit of $2,500. Progress payment of 80% ($20,000) is due upon installation completion. Final payment of 10% ($2,500) is due after final inspection.`,
      `Project specifications: 20 solar panels, 400W each. Includes microinverters, monitoring system, and 25-year warranty. Estimated annual production: 12,000 kWh. Expected ROI: 7-8 years.`,
      `Installation crew: 2 technicians scheduled. Duration: 2-3 days. Permits obtained. HOA approval received. Utility interconnection application submitted.`,
      `Customer contact: Phone ${u.phone}, Email ${u.email}. Preferred contact method: email. Best time to call: weekday afternoons.`,
    ];

    for (const content of chunks) {
      const embedding = Array.from({ length: 384 }, () => Math.random() * 2 - 1);
      await prisma.knowledgeChunk.create({
        data: {
          documentId: docs[0].id,
          customerId: customer.id,
          content,
          source: 'Contract / Receipt /
