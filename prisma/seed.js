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
