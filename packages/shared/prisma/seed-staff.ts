import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding staff...');

  // Create sample salesmen
  const salesman1 = await prisma.staff.create({
    data: {
      name: 'John Smith',
      role: 'salesman',
      email: 'john@simpexrepipe.com',
      phone: '555-0101',
      color: '#3B82F6',
      workingHours: {
        monday: { start: '08:00', end: '17:00' },
        tuesday: { start: '08:00', end: '17:00' },
        wednesday: { start: '08:00', end: '17:00' },
        thursday: { start: '08:00', end: '17:00' },
        friday: { start: '08:00', end: '17:00' }
      }
    }
  });

  const salesman2 = await prisma.staff.create({
    data: {
      name: 'Mike Johnson',
      role: 'salesman',
      email: 'mike@simpexrepipe.com',
      phone: '555-0102',
      color: '#10B981'
    }
  });

  // Create sample service techs
  const tech1 = await prisma.staff.create({
    data: {
      name: 'Dave Martinez',
      role: 'service_tech',
      email: 'dave@simpexrepipe.com',
      phone: '555-0201',
      color: '#F59E0B'
    }
  });

  const tech2 = await prisma.staff.create({
    data: {
      name: 'Tom Wilson',
      role: 'service_tech',
      email: 'tom@simpexrepipe.com',
      phone: '555-0202',
      color: '#EF4444'
    }
  });

  console.log('✓ Staff seeded successfully');
  console.log(`  - ${salesman1.name} (Salesman)`);
  console.log(`  - ${salesman2.name} (Salesman)`);
  console.log(`  - ${tech1.name} (Service Tech)`);
  console.log(`  - ${tech2.name} (Service Tech)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
