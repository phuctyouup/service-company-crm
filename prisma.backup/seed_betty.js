/**
 * prisma/seed_betty.js
 * Creates sample users, customers, orders, documents, intents and knowledge chunks.
 */
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const { getEmbedding } = require('../apps/worker/src/chatbot/embeddings');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding DB with sample data for Betty...');

  // Counter
  await prisma.counter.upsert({
    where: { id: 'contract' },
    update: { value: 1001 },
    create: { id: 'contract', value: 1001 }
  });

  // Users + Customers
  const users = [];
  for (let i = 1; i <= 3; i++) {
    const email = `test${i}@example.com`;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: `hashed-${i}`,
        role: i === 1 ? 'admin' : 'customer'
      }
    });
    const customer = await prisma.customer.create({
      data: {
        name: `Test Customer ${i}`,
        email,
        role: 'customer',
        userId: user.id
      }
    });
    users.push({ user, customer });
  }

  // Orders
  await prisma.order.create({
    data: {
      customerId: users[0].customer.id,
      status: 'Active',
      tasks: [],
      inspectionDates: [],
      propertyId: 'prop-100',
      division: 'plumbing',
      contractNumber: 1001
    }
  });

  // Documents - create placeholder files in uploads and create Document rows
  const uploadsDir = path.join(__dirname, '..', 'apps', 'api', 'src', 'documents', 'uploads');
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const file1 = path.join(uploadsDir, 'contract-1001.txt');
    fs.writeFileSync(file1, 'Sample contract content for contract 1001. Warranty: 2 years. Price: $1234.', 'utf8');
    const doc1 = await prisma.document.create({
      data: {
        customerId: users[0].customer.id,
        title: 'Sample Contract 1001',
        s3Key: 'local/contract-1001.txt',
        mimeType: 'text/plain',
        type: 'contract'
      }
    });

    const file2 = path.join(uploadsDir, 'warranty-1002.txt');
    fs.writeFileSync(file2, 'Warranty details: 5 year warranty on part X. See section 4.', 'utf8');
    const doc2 = await prisma.document.create({
      data: {
        customerId: users[1].customer.id,
        title: 'Warranty 1002',
        s3Key: 'local/warranty-1002.txt',
        mimeType: 'text/plain',
        type: 'warranty'
      }
    });

    // Pre-fill some knowledge chunks (embedding generation)
    const chunks = [
      { source: 'contract-1001.txt', content: 'Warranty: 2 years. Price: $1234.', customerId: users[0].customer.id },
      { source: 'warranty-1002.txt', content: 'Warranty details: 5 year warranty on part X. See section 4.', customerId: users[1].customer.id }
    ];
    for (const c of chunks) {
      // generate embedding (if HF token set)
      let emb = [];
      try {
        emb = await getEmbedding(c.content);
      } catch (err) {
        emb = Array(384).fill(0); // fallback vector
      }
      await prisma.knowledgeChunk.create({
        data: {
          documentId: null,
          source: c.source,
          content: c.content,
          embedding: emb,
          customerId: c.customerId
        }
      });
    }
  } catch (err) {
    console.warn('Could not write sample uploads or create chunks:', err);
  }

  // Seed intents from default file
  const intentsFile = path.join(__dirname, '..', 'apps', 'worker', 'src', 'chatbot', 'intents.json');
  try {
    const raw = fs.readFileSync(intentsFile, 'utf8');
    const parsed = JSON.parse(raw);
    const groups = Object.values(parsed);
    for (const group of groups) {
      const intents = group.intents || [];
      for (const intent of intents) {
        await prisma.intent.create({
          data: {
            tag: null,
            patterns: intent.patterns,
            responses: intent.responses
          }
        });
      }
    }
  } catch (err) {
    console.warn('Could not seed intents:', err);
  }

  console.log('Seeding complete.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
