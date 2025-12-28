// apps/api/src/routes/crm/followups.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// POST /api/crm/followups - Create a new follow-up
router.post("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { estimateId, method, notes, outcome, completedAt } = req.body;

  try {
    const followUp = await prisma.followUp.create({
      data: {
        estimateId,
        method,
        notes: notes || null,
        outcome: outcome || null,
        completedAt: completedAt ? new Date(completedAt) : new Date(),
        createdBy: null, // You can add user tracking here
      },
    });

    // Update estimate's follow-up count and last follow-up date
    await prisma.estimate.update({
      where: { id: estimateId },
      data: {
        followUpCount: { increment: 1 },
        lastFollowUp: new Date(),
      },
    });

    res.json(followUp);
  } catch (error) {
    console.error("Create follow-up error:", error);
    res.status(500).json({ error: "Failed to create follow-up" });
  }
});

// GET /api/crm/followups?estimateId=xxx - Get follow-ups for an estimate
router.get("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { estimateId } = req.query;

  try {
    const where: any = {};
    if (estimateId) where.estimateId = estimateId;

    const followUps = await prisma.followUp.findMany({
      where,
      include: {
        estimate: {
          select: {
            id: true,
            estimateNumber: true,
            customer: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(followUps);
  } catch (error) {
    console.error("Get follow-ups error:", error);
    res.status(500).json({ error: "Failed to load follow-ups" });
  }
});

export default router;
