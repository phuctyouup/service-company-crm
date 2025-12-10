#!/bin/bash
# packages/shared/prisma/create-test-customer.sh
# Run this from anywhere – it always works

cd "$(dirname "$0")" || exit 1

cat > temp-create-test.ts <<'EOF'
import { PrismaClient } from './client';

const prisma = new PrismaClient();

async function main() {
  await prisma.customer.deleteMany({ where: { email: 'test@test.com' } }).catch(() => {});

  const customer = await prisma.customer.create({
    data: {
      firstName: "test",
      lastName: "what",
      email: "test@test.com",
      phone: "714-555-8989",
      street: "test st.",
      city: "test",
      state: "test",
      zipCode: "12345",
      password: "testpass", // your login route will hash it
      // Add any other required fields below if your schema complains
      // status: "active",
      // role: "customer",
    },
  });

  console.log("\nTEST CUSTOMER CREATED");
  console.log("Email   : test@test.com");
  console.log("Password: testpass");
  console.log("ID      :", customer.id);
  console.log("\nNow log in:");
  echo "curl -c cookies.txt -X POST http://localhost:3001/auth/login \\"
  echo "  -H 'Content-Type: application/json' \\"
  echo "  -d '{\"email\":\"test@test.com\",\"password\":\"testpass\"}'"
  console.log("\nThen import cookies.txt into your browser.\n");
}

main().finally(() => prisma.$disconnect());
EOF

npx ts-node temp-create.ts
rm temp-create.ts
