import { Prisma, PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import { minioClient, CUSTOMER_DOCUMENTS_BUCKET } from '../src/minio';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('🌱 Starting comprehensive seed...');

  // 1. Create test user for portal access
  console.log('Creating test user...');
  const testUser = await prisma.user.upsert({
    where: { email: 'dev@1.com' },
    update: {},
    create: {
      email: 'dev@1.com',
      passwordHash: hashPassword('dev123'),
      role: 'admin',
      name: 'dev one'
    }
  });
  console.log('✓ Test user created:', testUser.email);

  // 2. Create CSR user
  console.log('Creating CSR user...');
  const csrUser = await prisma.user.upsert({
    where: { email: 'csr@gmail.com' },
    update: {},
    create: {
      email: 'csr@gmail.com',
      passwordHash: hashPassword('csr123'),
      role: 'csr',
      name: 'Jane Smith'
    }
  });
  console.log('✓ CSR user created:', csrUser.email);

  // 3. Create staff members
  console.log('Creating staff...');
  const salesman1 = await prisma.staff.upsert({
    where: { email: 'john@simpexrepipe.com' },
    update: {},
    create: {
      name: 'John Martinez',
      role: 'salesman',
      email: 'john@simpexrepipe.com',
      phone: '555-0101',
      color: '#3B82F6'
    }
  });

  const tech1 = await prisma.staff.upsert({
    where: { email: 'mike@simpexrepipe.com' },
    update: {},
    create: {
      name: 'Mike Johnson',
      role: 'service_tech',
      email: 'mike@simpexrepipe.com',
      phone: '555-0201',
      color: '#10B981'
    }
  });
  console.log('✓ Staff created');

  // 4. Create customer with full details
  console.log('Creating customer...');
  const customer = await prisma.customer.create({
    data: {
      name: 'Robert & Sarah Williams',
      firstName: 'Robert',
      lastName: 'Williams',
      email: 'test@test.com',
      primaryPhone: '714-555-1234',
      secondaryPhone: '714-555-5678',
      preferredContact: 'phone',
      serviceAddress: '123 Oak Street',
      serviceCity: 'Garden Grove',
      serviceState: 'CA',
      serviceZip: '92840',
      billingAddress: '123 Oak Street',
      billingCity: 'Garden Grove',
      billingState: 'CA',
      billingZip: '92840',
      billingSameAsService: true,
      isGated: true,
      gateType: 'code',
      gateInstructions: 'Gate code is #5432. Call if needed.',
      referralSource: 'Google Search',
      initialRequest: 'Need whole house repipe - old galvanized pipes',
      userId: testUser.id
    }
  });
  console.log('✓ Customer created:', customer.name);

  // 5. Upload sample documents to MinIO
  console.log('Uploading sample documents...');
  
  // Contract document
  const contractContent = `
REPIPE CONTRACT AGREEMENT

Customer: ${customer.name}
Address: ${customer.serviceAddress}, ${customer.serviceCity}, ${customer.serviceState} ${customer.serviceZip}
Date: ${new Date().toLocaleDateString()}

SCOPE OF WORK:
- Complete whole-house repipe
- Replace all galvanized pipes with PEX
- Includes 3 bathrooms, kitchen, laundry
- Wall patching and paint touch-up included

TOTAL COST: $8,500.00
Deposit: $2,500.00 (Due upon signing)
Balance: $6,000.00 (Due upon completion)

TIMELINE: 3-5 business days

Customer Signature: _______________  Date: __________
Contractor Signature: _____________  Date: __________
  `;

  const contractBuffer = Buffer.from(contractContent, 'utf-8');
  const contractKey = `customers/${customer.id}/${Date.now()}-contract.txt`;
  
  await minioClient.putObject(
    CUSTOMER_DOCUMENTS_BUCKET,
    contractKey,
    contractBuffer,
    contractBuffer.length,
    { 'Content-Type': 'text/plain' }
  );

  const contractDoc = await prisma.document.create({
    data: {
      customerId: customer.id,
      title: 'Repipe Contract Agreement',
      s3Key: contractKey,
      mimeType: 'text/plain',
      type: 'contract'
    }
  });
  console.log('✓ Contract uploaded');

  // Receipt document
  const receiptContent = `
INVOICE / RECEIPT

Invoice #: INV-001
Date: ${new Date().toLocaleDateString()}

BILL TO:
${customer.name}
${customer.serviceAddress}
${customer.serviceCity}, ${customer.serviceState} ${customer.serviceZip}

DESCRIPTION                    AMOUNT
------------------------------------
Deposit - Whole House Repipe   $2,500.00
------------------------------------
TOTAL PAID:                    $2,500.00

Payment Method: Check #1234
Payment Date: ${new Date().toLocaleDateString()}

BALANCE DUE: $6,000.00 (Upon completion)

Thank you for your business!
Simpex Repipe & Plumbing
  `;

  const receiptBuffer = Buffer.from(receiptContent, 'utf-8');
  const receiptKey = `customers/${customer.id}/${Date.now()}-receipt.txt`;
  
  await minioClient.putObject(
    CUSTOMER_DOCUMENTS_BUCKET,
    receiptKey,
    receiptBuffer,
    receiptBuffer.length,
    { 'Content-Type': 'text/plain' }
  );

  const receiptDoc = await prisma.document.create({
    data: {
      customerId: customer.id,
      title: 'Deposit Receipt',
      s3Key: receiptKey,
      mimeType: 'text/plain',
      type: 'receipt'
    }
  });
  console.log('✓ Receipt uploaded');

  // Work Order
  const workOrderContent = `
WORK ORDER

WO #: WO-2024-001
Customer: ${customer.name}
Address: ${customer.serviceAddress}
Phone: ${customer.primaryPhone}

SCHEDULED DATE: ${new Date(Date.now() + 86400000 * 2).toLocaleDateString()}
ASSIGNED TO: ${tech1.name}

WORK TO BE PERFORMED:
□ Inspect existing plumbing system
□ Remove old galvanized pipes
□ Install new PEX piping throughout house
□ Test all connections for leaks
□ Patch walls and ceiling access points
□ Paint touch-ups
□ Final walkthrough with homeowner

SPECIAL NOTES:
- Property is gated (code: #5432)
- Customer prefers morning appointments
- Protect hardwood floors in living room

MATERIALS NEEDED:
- PEX piping (various sizes)
- Fittings and connectors
- Shut-off valves
- Drywall repair materials
- Paint (customer to provide color)
  `;

  const workOrderBuffer = Buffer.from(workOrderContent, 'utf-8');
  const workOrderKey = `customers/${customer.id}/${Date.now()}-workorder.txt`;
  
  await minioClient.putObject(
    CUSTOMER_DOCUMENTS_BUCKET,
    workOrderKey,
    workOrderBuffer,
    workOrderBuffer.length,
    { 'Content-Type': 'text/plain' }
  );

  const workOrderDoc = await prisma.document.create({
    data: {
      customerId: customer.id,
      title: 'Work Order - Repipe Job',
      s3Key: workOrderKey,
      mimeType: 'text/plain',
      type: 'work_order'
    }
  });
  console.log('✓ Work order uploaded');

  // 6. Create repipe estimate with appointment
  console.log('Creating repipe estimate...');
  const repipeEstimate = await prisma.estimate.create({
    data: {
      estimateNumber: `REP-${Date.now().toString().slice(-8)}`,
      customerId: customer.id,
      type: 'repipe',
      title: 'Whole House Repipe',
      description: 'Complete repipe of 1,800 sq ft home',
      amount: 8500.00,
      bedrooms: 3,
      bathrooms: 2,
      stories: 1,
      yearBuilt: 1975,
      hasLeak: false,
      hasWaterFiltration: false,
      status: 'approved',
      createdBy: csrUser.id,
      createdByName: csrUser.name,
      appointment: {
        create: {
          scheduledDate: new Date(Date.now() + 86400000 * 2), // 2 days from now
          startTime: '09:00',
          endTime: '11:00',
          assignedTo: salesman1.name,
          assignedToId: salesman1.id,
          assignedRole: 'salesman',
          status: 'scheduled'
        }
      }
    }
  });
  console.log('✓ Repipe estimate created');

 // 7. Create checklist (mostly complete)
console.log('Creating checklist...');
await prisma.checklistTemplate.upsert({
  where: { id: "repipe-template" },
  update: {
    name: 'Repipe Checklist',
    jobType: 'repipe',
    steps: [
      { id: "step-1", title: "Initial inspection", completed: false, order: 1 },
      { id: "step-2", title: "Materials ordered", completed: false, order: 2 },
      { id: "step-3", title: "Permit obtained", completed: false, order: 3 },
      { id: "step-4", title: "Old pipes removed", completed: false, order: 4 },
      { id: "step-5", title: "New PEX installed", completed: false, order: 5 },
      { id: "step-6", title: "Pressure test passed", completed: false, order: 6 },
      { id: "step-7", title: "Walls patched", completed: false, order: 7 },
      { id: "step-8", title: "Final payment received", completed: false, order: 8 },
    ],
  },
  create: {      
    id: "repipe-template",
    name: "Repipe Checklist",
    jobType: "Repipe",
    steps: [
      { id: "step-1", title: "Initial inspection", completed: true, order: 1 },
      { id: "step-2", title: "Materials ordered", completed: true, order: 2 },
      { id: "step-3", title: "Permit obtained", completed: true, order: 3 },
      { id: "step-4", title: "Old pipes removed", completed: true, order: 4 },
      { id: "step-5", title: "New PEX installed", completed: true, order: 5 },
      { id: "step-6", title: "Pressure test passed", completed: true, order: 6 },
      { id: "step-7", title: "Walls patched", completed: false, order: 7 },
      { id: "step-8", title: "Final payment received", completed: false, order: 8 }, 
    ],
  },
});
console.log('✓ Checklist created');

  // 8. Create knowledge chunks for Betty
  console.log('Creating knowledge chunks for Betty...');
  
  await prisma.knowledgeChunk.create({
    data: {
      documentId: contractDoc.id,
      customerId: customer.id,
      source: 'Repipe Contract',
      content: contractContent,
      embedding: [] // Would normally generate actual embeddings
    }
  });

  await prisma.knowledgeChunk.create({
    data: {
      documentId: receiptDoc.id,
      customerId: customer.id,
      source: 'Deposit Receipt',
      content: receiptContent,
      embedding: []
    }
  });

  console.log('✓ Knowledge chunks created');

  console.log('\n✅ Seed completed successfully!\n');
  console.log('📋 Test Accounts Created:');
  console.log('   Customer Portal: test@test.com / test123');
  console.log('   CSR Login: csr@simpexrepipe.com / csr123');
  console.log('\n📄 Documents:');
  console.log(`   - Contract: ${contractDoc.title}`);
  console.log(`   - Receipt: ${receiptDoc.title}`);
  console.log(`   - Work Order: ${workOrderDoc.title}`);
  console.log('\n👤 Customer: Robert & Sarah Williams');
  console.log('   Address: 123 Oak Street, Garden Grove, CA');
  console.log('   Phone: 714-555-1234');
  console.log('\n📅 Appointment: 2 days from now at 9:00 AM');
  console.log('   Assigned to:', salesman1.name);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
