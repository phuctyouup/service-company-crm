// apps/api/src/routes/crm/followups.ts
import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();

// POST /api/crm/followups
router.post('/', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { estimateId, method, notes, outcome, scheduledAt, createdBy } = req.body;

  try {
    const followUp = await prisma.followUp.create({
      data: {
        estimateId,
        method,
        notes,
        outcome,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        completedAt: outcome ? new Date() : null,
        createdBy
      }
    });

    // Update estimate follow-up count and dates
    const estimate = await prisma.estimate.findUnique({
      where: { id: estimateId },
      select: { followUpCount: true }
    });

    await prisma.estimate.update({
      where: { id: estimateId },
      data: {
        followUpCount: (estimate?.followUpCount || 0) + 1,
        lastFollowUp: new Date(),
        nextFollowUp: scheduledAt ? new Date(scheduledAt) : null
      }
    });

    res.json(followUp);
  } catch (error) {
    console.error('Create follow-up error:', error);
    res.status(500).json({ error: 'Failed to create follow-up' });
  }
});

// GET /api/crm/followups/estimate/:estimateId
router.get('/estimate/:estimateId', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const followUps = await prisma.followUp.findMany({
      where: { estimateId: req.params.estimateId },
      orderBy: { createdAt: 'desc' }
    });

    res.json(followUps);
  } catch (error) {
    console.error('Get follow-ups error:', error);
    res.status(500).json({ error: 'Failed to load follow-ups' });
  }
});

// GET /api/crm/followups/upcoming
router.get('/upcoming', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const upcoming = await prisma.followUp.findMany({
      where: {
        scheduledAt: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
        },
        completedAt: null
      },
      include: {
        estimate: {
          include: {
            customer: { select: { id: true, name: true, email: true } }
          }
        }
      },
      orderBy: { scheduledAt: 'asc' }
    });

    res.json(upcoming);
  } catch (error) {
    console.error('Get upcoming follow-ups error:', error);
    res.status(500).json({ error: 'Failed to load upcoming follow-ups' });
  }
});

export default router;
