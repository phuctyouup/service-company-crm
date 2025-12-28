// scripts/create-admin.ts
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import * as readline from 'readline';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
}

async function main() {
  console.log('\n🔐 Create New ADMIN User\n');

  const name = await question('Admin Name: ');
  const email = await question('Email: ');
  const password = await question('Password: ');

 if (!name || !email || !password) {
    console.error('❌ All fields are required');
    process.exit(1);
  }
  
  
  try {
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash: hashPassword(password),
        role: 'admin',
             }
    });

 console.log('\n✅ Admin user created successfully!');
    console.log(`   Name: ${name}`);
    console.log(`   Email: ${email}`);
    console.log(`   Role: Admin`);
    console.log(`   ID: ${user.id}\n`);
  } catch (error: any) {
    if (error.code === 'P2002') {
      console.error('\n❌ Error: Email already exists\n');
    } else {
      console.error('\n❌ Error creating user:', error.message, '\n');
    }
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
   
