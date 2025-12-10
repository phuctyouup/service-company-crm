// apps/api/src/routes/crm/stats.ts
import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();

// GET /api/crm/stats
router.get('/', async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const [
      repipeEstimates,
      serviceEstimates,
      activeJobs,
      completedJobs,
      pendingFollowUps,
      lostEstimates,
      recentEstimates,
      recentJobs
    ] = await Promise.all([
      // Repipe estimates count
      prisma.estimate.count({
        where: { type: 'repipe', status: { notIn: ['converted', 'lost'] } }
      }),
      
      // Service estimates count
      prisma.estimate.count({
        where: { type: 'service', status: { notIn: ['converted', 'lost'] } }
      }),
      
      // Active jobs
      prisma.job.count({
        where: { status: { in: ['pending', 'in_progress'] } }
      }),
      
      // Completed jobs
      prisma.job.count({
        where: { status: 'completed' }
      }),
      
      // Pending follow-ups
      prisma.followUp.count({
        where: {
          scheduledAt: { lte: new Date() },
          completedAt: null
        }
      }),
      
      // Lost estimates
      prisma.estimate.count({
        where: { status: 'lost' }
      }),
      
      // Recent estimates (last 5)
      prisma.estimate.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true } }
        }
      }),
      
      // Recent jobs (last 5)
      prisma.job.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true } }
        }
      })
    ]);

    res.json({
      estimates: {
        repipe: repipeEstimates,
        service: serviceEstimates,
        total: repipeEstimates + serviceEstimates
      },
      jobs: {
        active: activeJobs,
        completed: completedJobs,
        total: activeJobs + completedJobs
      },
      followUps: {
        pending: pendingFollowUps
      },
      lost: lostEstimates,
      recent: {
        estimates: recentEstimates,
        jobs: recentJobs
      }
    });
  } catch (error) {
    console.error('Get CRM stats error:', error);
    res.status(500).json({ error: 'Failed to load CRM stats' });
  }
});

export default router;
