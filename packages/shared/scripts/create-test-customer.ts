// create-test-customer.ts  ← ROOT OF PROJECT
import { execSync } from 'child_process';

const script = `
import { PrismaClient } from './client';

const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.customer.deleteMany({ where: { email: 'test@best.com' } }).catch(() => {});

    const customer = await prisma.customer.create({
      data: {
        firstName: 'test',
        lastName: 'what',
        email: 'test@best.com',
        phone: '714-555-8989',
        street: 'test st.',
        city: 'test',
        state: 'test',
        zipCode: '12345',
        password: 'testpass',   // your login route will hash it
      },
    });

    console.log('\\nTEST CUSTOMER CREATED!');
    console.log('Email   : test@best.com');
    console.log('Password: testpass');
    console.log('ID      : ' + customer.id);
    console.log('\\nNow run this to log in and save cookie:');
    console.log('\\ncurl -c cookies.txt -X POST http://localhost:3001/auth/login \\\\\\n  -H \"Content-Type: application/json\" \\\\\\n  -d \\'{\"email\":\"test@test.com\",\"password\":\"testpass\"}\\'\\n');
    console.log('Then import cookies.txt into your browser with EditThisCookie extension.\\n');
  } catch (e: any) {
    console.error('Failed:', e.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
`;

try {
  console.log('Creating test customer... (make sure API is OFF)\n');
  execSync(`npx ts-node -e "${script}"`, {
    cwd: './packages/shared/prisma',
    stdio: 'inherit',
  });
} catch (e) {
  console.error('\nScript failed. Make sure your API server is NOT running (it locks the DB).');
}
