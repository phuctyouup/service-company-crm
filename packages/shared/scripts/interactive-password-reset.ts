// Save as: packages/shared/scripts/interactive-password-reset.ts
// Run with: cd packages/shared && tsx scripts/interactive-password-reset.ts

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as readline from 'readline';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  Interactive Password Reset Tool');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const email = await question('Enter customer email: ');
  
  if (!email || !email.includes('@')) {
    console.error('❌ Invalid email address');
    process.exit(1);
  }

  // Find user
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { customer: true },
  });

  if (!user) {
    console.error(`❌ No user found with email: ${email}`);
    process.exit(1);
  }

  console.log(`\n✅ Found user: ${user.email}`);
  if (user.customer) {
    console.log(`   Customer: ${user.customer.name}`);
  }
  console.log();

  const newPassword = await question('Enter new password: ');
  
  if (!newPassword || newPassword.length < 6) {
    console.error('❌ Password must be at least 6 characters');
    process.exit(1);
  }

  const confirmPassword = await question('Confirm new password: ');

  if (newPassword !== confirmPassword) {
    console.error('❌ Passwords do not match');
    process.exit(1);
  }

  // Hash the new password
  const passwordHash = await bcrypt.hash(newPassword, 10);

  // Update user
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Password reset successful!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Email:    ${email}`);
  console.log(`Password: ${newPassword}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => {
    console.error('Error:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
