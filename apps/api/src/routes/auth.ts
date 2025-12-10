import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import { prisma } from "@app/shared/prisma";
const router = Router();

// Helper to hash passwords (simple SHA256 - in production use bcrypt!)
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Admin/Customer/CSR Login
router.post('/login', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    // Find user by email
    const user = await Prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { customer: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const hashedPassword = hashPassword(password);
    if (user.passwordHash !== hashedPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if user has admin or csr role for backend access
    // Remove this check if customers also need to login via this endpoint
    if (user.role !== 'admin' && user.role !== 'csr' && user.role !== 'customer') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Success! Return user info
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        customerId: user.customer?.id
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Register new user (optional - if you want self-registration)
router.post('/register', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email, password, and name required' });
  }

  try {
    const hashedPassword = hashPassword(password);

    // Create user and customer in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          passwordHash: hashedPassword,
          role: 'customer'
        }
      });

      const customer = await tx.customer.create({
        data: {
          name,
          email: email.toLowerCase().trim(),
          role: 'customer',
          userId: user.id
        }
      });

      return { user, customer };
    });

    res.json({
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
        customerId: result.customer.id
      }
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Logout (placeholder - implement session management as needed)
router.post('/logout', (req, res) => {
  // Clear cookies/session here if you're using them
  res.json({ success: true, message: 'Logged out' });
});

export default router;
