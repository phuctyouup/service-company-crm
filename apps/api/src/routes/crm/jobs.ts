// apps/api/src/routes/crm/jobs.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// GET /api/crm/jobs
router.get("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { status, type, customerId } = req.query;

  try {
    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (customerId) where.customerId = customerId;

    const jobs = await prisma.job.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, email: true } },
        estimate: { select: { id: true, estimateNumber: true, amount: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(jobs);
  } catch (error) {
    console.error("Get jobs error:", error);
    res.status(500).json({ error: "Failed to load jobs" });
  }
});

// GET /api/crm/jobs/:id
router.get("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        estimate: true,
      },
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.json(job);
  } catch (error) {
    console.error("Get job error:", error);
    res.status(500).json({ error: "Failed to load job" });
  }
});

// PUT /api/crm/jobs/:id
router.put("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { status, startDate, completionDate, portalCreated, portalUrl } =
    req.body;

  try {
    const data: any = {};
    if (status) data.status = status;
    if (startDate) data.startDate = new Date(startDate);
    if (completionDate) data.completionDate = new Date(completionDate);
    if (portalCreated !== undefined) data.portalCreated = portalCreated;
    if (portalUrl) data.portalUrl = portalUrl;

    const job = await prisma.job.update({
      where: { id: req.params.id },
      data,
      include: { customer: true },
    });

    res.json(job);
  } catch (error) {
    console.error("Update job error:", error);
    res.status(500).json({ error: "Failed to update job" });
  }
});

export default router;
