import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2] || 'test@test.com';
  
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  });

  if (!user) {
    console.error('❌ User not found:', email);
    process.exit(1);
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 3600000);

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      token,
      expiresAt
    }
  });

  console.log('\n✅ Token generated!');
  console.log('🔗 http://localhost:3000/portal/reset-password?token=' + token + '\n');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
