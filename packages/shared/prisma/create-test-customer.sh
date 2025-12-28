#!/bin/bash
# packages/shared/prisma/create-test-customer.sh

cd "$(dirname "$0")" || exit 1

cat > temp-create-test.ts <<'EOF'
import { PrismaClient } from './client';

const prisma = new PrismaClient();

async function main() {
  await prisma.customer.deleteMany({ where: { email: 'test@best.com' } }).catch(() => {});

  const customer = await prisma.customer.create({
    data: {
      firstName: "test",
      lastName: "what",
      email: "test@best.com",
      phone: "714-555-8989",
      street: "test st.",
      city: "test",
      state: "test",
      zipCode: "12345",
      password: "testpass",
    },
  });

  console.log("\nTEST CUSTOMER CREATED");
  console.log("Email   : test@best.com");
  console.log("Password: testpass");
  console.log("ID      :", customer.id);

  console.log(`
Now log in:
curl -c cookies.txt -X POST http://localhost:3001/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"test@best.com","password":"testpass"}'
`);
}

main().finally(() => prisma.$disconnect());
EOF

npx ts-node ./temp-create.ts
rm ./temp-create.ts
