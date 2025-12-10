import { PrismaClient } from '@app/shared/prisma';
const prisma = new PrismaClient();

async function main() {
  console.log('Clearing data...');
  await prisma.$executeRaw`TRUNCATE TABLE "User", "Customer", "Document", "Order", "KnowledgeChunk", "Intent", "ChatLog", "ChecklistTemplate", "CustomerChecklist", "PasswordResetToken" RESTART IDENTITY CASCADE;`;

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

    const docs = await Promise.all([
      prisma.document.create({ data: { customerId: customer.id, title: 'Solar Installation Contract', s3Key: `contracts/${customer.id}/contract_001.pdf`, mimeType: 'application/pdf', type: 'contract' } }),
      prisma.document.create({ data: { customerId: customer.id, title: 'Deposit Receipt', s3Key: `receipts/${customer.id}/receipt_001.pdf`, mimeType: 'application/pdf', type: 'receipt' } }),
      prisma.document.create({ data: { customerId: customer.id, title: 'Project Specifications', s3Key: `specs/${customer.id}/specs_001.pdf`, mimeType: 'application/pdf', type: 'specification' } }),
    ]);

    console.log('Created 3 documents for', u.name);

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
          source: 'Contract / Receipt / Specs',
          embedding,
        },
      });
    }
    console.log('Created 5 knowledge chunks for Betty');

    await prisma.order.create({
      data: {
        customerId: customer.id,
        status: 'Active',
        contractNumber: 10001 + i,
        division: 'Residential Solar',
        propertyId: `PROP-${1000 + i}`,
        tasks: [
          { id: 1, name: 'Sign Contract', status: 'completed', dueDate: new Date(Date.now() - 7 * 86400000).toISOString() },
          { id: 2, name: 'Make Deposit', status: 'completed', dueDate: new Date(Date.now() - 5 * 86400000).toISOString() },
          { id: 3, name: 'Upload Site Photos', status: 'pending', dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
          { id: 4, name: 'Schedule Installation', status: 'upcoming', dueDate: new Date(Date.now() + 14 * 86400000).toISOString() },
        ],
        inspectionDates: {
          siteInspection: new Date(Date.now() - 3 * 86400000).toISOString(),
          finalInspection: null,
        },
      },
    });
    console.log('Created order for', u.name);
  }

  await prisma.checklistTemplate.create({
    data: {
      name: 'Standard Solar Installation',
      jobType: 'Solar Installation',
      steps: [
        { id: 1, title: 'Sign Contract', description: 'Review and sign installation contract', type: 'sign' },
        { id: 2, title: 'Make Deposit', description: 'Pay 10% deposit', type: 'payment' },
        { id: 3, title: 'Upload Site Photos', description: 'Upload photos of installation site', type: 'upload' },
        { id: 4, title: 'Schedule Installation', description: 'Choose installation date', type: 'schedule' },
        { id: 5, title: 'Installation Complete', description: 'Installation crew completes work', type: 'milestone' },
        { id: 6, title: 'Final Inspection', description: 'City/county final inspection', type: 'milestone' },
        { id: 7, title: 'Final Payment', description: 'Pay remaining balance', type: 'payment' },
      ],
    },
  });
  console.log('Created checklist template');

  const intents = [
    { tag: 'greeting', patterns: ['hi', 'hello', 'hey', 'good morning', 'good afternoon'], responses: ['Hello! How can I help you today?', 'Hi there! What can I do for you?', 'Hey! How can I assist you with your solar project?'] },
    { tag: 'payment', patterns: ['payment', 'pay', 'deposit', 'how much', 'cost', 'price'], responses: ['Your payment schedule is: 10% deposit, 80% progress payment, and 10% final payment.', 'You can make payments through your dashboard. Let me know if you need help!'] },
    { tag: 'schedule', patterns: ['schedule', 'when', 'installation date', 'appointment'], responses: ['Your installation is scheduled in your project checklist. Check your dashboard for the exact date.', 'You can schedule your installation through the dashboard once all prerequisites are complete.'] },
    { tag: 'documents', patterns: ['document', 'contract', 'receipt', 'paperwork', 'download'], responses: ['All your documents are available in the Documents tab. You can download or print them anytime.', 'Your contracts, receipts, and specifications are stored in the Documents section.'] },
  ];

  for (const intent of intents) {
    await prisma.intent.create({ data: intent });
  }
  console.log('Created 4 intents for Betty');

  await prisma.chatLog.create({
    data: {
      userMessage: 'When is my installation scheduled?',
      botResponse: 'Your installation is scheduled in your project checklist. Check your dashboard for the exact date.',
      similarity: 0.89,
    },
  });
  console.log('Created sample chat log');

  console.log('');
  console.log('Database seeded successfully!');
  console.log('Summary:');
  console.log(' - 5 Users created');
  console.log(' - 5 Customers created');
  console.log(' - 15 Documents created');
  console.log(' - 25 Knowledge chunks created');
  console.log(' - 5 Orders created');
  console.log(' - 1 Checklist template created');
  console.log(' - 4 Intents created');
  console.log(' - 1 Sample chat log created');
  console.log('');
  console.log('Test Users:');
  users.forEach(u => console.log(` - ${u.email}`));
}

main()
  .then(async () => {
    console.log('Seed complete');
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error('Seed failed', err);
    await prisma.$disconnect();
    process.exit(1);
  });
