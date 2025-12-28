// Save as: packages/shared/scripts/seed-crm-data.ts
// Run with: cd packages/shared && npx tsx scripts/seed-crm-data.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding CRM data...\n');

  // Get existing customers
  const customers = await prisma.customer.findMany({ take: 5 });

  if (customers.length === 0) {
    console.log('❌ No customers found. Run seed.ts first!');
    return;
  }

  console.log(`Found ${customers.length} customers\n`);

  // Create estimates for each customer
  for (let i = 0; i < customers.length; i++) {
    const customer = customers[i];
    const isRepipe = i % 2 === 0;

    // Create estimate
    const estimate = await prisma.estimate.create({
      data: {
        estimateNumber: isRepipe ? `REP-${10000 + i}` : `SVC-${20000 + i}`,
        customerId: customer.id,
        type: isRepipe ? 'repipe' : 'service',
        title: isRepipe ? 'Full House Repipe' : 'Water Heater Service',
        description: isRepipe 
          ? 'Complete copper to PEX repipe with manifold system'
          : 'Water heater repair and maintenance',
        amount: isRepipe ? 15000 : 500,
        status: i === 0 ? 'draft' : i === 1 ? 'sent' : i === 2 ? 'approved' : 'converted',
        // Repipe specific fields
        bedrooms: isRepipe ? 3 : null,
        bathrooms: isRepipe ? 2 : null,
        stories: isRepipe ? 1 : null,
        yearBuilt: isRepipe ? 1985 : null,
        // Service specific
        serviceDescription: !isRepipe ? 'Replace heating element and thermostat' : null,
      }
    });

    console.log(`✅ Created estimate ${estimate.estimateNumber} for ${customer.name}`);

    // Convert some estimates to jobs
    if (i >= 3) {
      const job = await prisma.job.create({
        data: {
          jobNumber: `JOB-${30000 + i}`,
          customerId: customer.id,
          estimateId: estimate.id,
          type: estimate.type,
          title: estimate.title,
          description: estimate.description || '',
          amount: estimate.amount || 0,
          status: i === 3 ? 'pending' : 'in_progress',
          startDate: new Date(),
        }
      });

      console.log(`✅ Created job ${job.jobNumber} from estimate`);
    }
  }

  // Create some follow-ups
  const sentEstimates = await prisma.estimate.findMany({
    where: { status: 'sent' },
    take: 2
  });

  for (const est of sentEstimates) 
  try {
    await prisma.followUp.create({
      data: {
        estimateId: est.id,
        date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        type: 'call',
        notes: 'Follow up on estimate status',
        status: 'pending',
      }
    });
  }

 finally {
  console.log(`\n✅ Seeding complete!`);
  console.log('\n📊 Summary:');
  
  const stats = {
    estimates: await prisma.estimate.count(),
    jobs: await prisma.job.count(),
    followUps: await prisma.followUp.count(),
  };

  console.log(`  Estimates: ${stats.estimates}`);
  console.log(`  Jobs: ${stats.jobs}`);
  console.log(`  Follow-ups: ${stats.followUps}`);
};
}
main()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
