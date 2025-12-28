import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.customer.deleteMany({ where: { email: 'dev@1.com' } }).catch(() => {});

  const customer = await prisma.customer.create({
    data: { name: "dev dev",
      //firstName: "dev",
      //lastName: "dev",
      email: "dev@.com",
      //serviceCity: "dev",
      //serviceState: "dev",
      //serviceZip: "12345",
      //password: "dev123", // your login route will hash it
      // Add any other required fields below if your 
      //primaryPhone: "714-555-9090",
      //serviceAddress: "dev st.",schema complains
      // status: "active",
      // role: "customer",
    },
  });

  console.log("\nTEST CUSTOMER CREATED");
  console.log("Email   : dev@1.com");
  console.log("Password: dev123");
  console.log("ID      :", customer.id);
  console.log("\nNow log in:");
  //echo "curl -c cookies.txt -X POST http://localhost:3001/auth/login \\"
  //echo "  -H 'Content-Type: application/json' \\"
  //echo "  -d '{\"email\":\"dev@.com\",\"password\":\"dev123\"}'"
  //console.log("\nThen import cookies.txt into your browser.\n");
}

main().finally(() => prisma.$disconnect());
