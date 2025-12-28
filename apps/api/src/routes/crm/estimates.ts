// apps/api/src/routes/crm/estimates.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

function generateEstimateNumber(type: string): string {
  const prefix = type === "repipe" ? "REP" : "SVC";
  const timestamp = Date.now().toString().slice(-8);
  return `${prefix}-${timestamp}`;
}

// GET /api/crm/estimates
router.get("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { status, type, customerId } = req.query;

  try {
    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (customerId) where.customerId = customerId;

    const estimates = await prisma.estimate.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            primaryPhone: true,
            serviceAddress: true,
          },
        },
        appointment: true,
        followUps: { orderBy: { createdAt: "desc" }, take: 1 },
        convertedToJob: { select: { id: true, jobNumber: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(estimates);
  } catch (error) {
    console.error("Get estimates error:", error);
    res.status(500).json({ error: "Failed to load estimates" });
  }
});

// POST /api/crm/estimates
router.post("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const {
    customerId,
    type,
    title,
    description,
    amount,
    // Repipe fields
    bedrooms,
    bathrooms,
    stories,
    yearBuilt,
    hasLeak,
    hasWaterFiltration,
    // Service fields
    serviceDescription,
    // Appointment
    appointment,
    // Tracking
    createdBy,
    createdByName,
  } = req.body;

  try {
    const estimateNumber = generateEstimateNumber(type);

    const estimate = await prisma.estimate.create({
      data: {
        estimateNumber,
        customerId,
        type,
        title,
        description,
        amount: amount ? parseFloat(amount) : null,
        // Repipe fields
        bedrooms: bedrooms ? parseInt(bedrooms) : null,
        bathrooms: bathrooms ? parseInt(bathrooms) : null,
        stories: stories ? parseInt(stories) : null,
        yearBuilt: yearBuilt ? parseInt(yearBuilt) : null,
        hasLeak: hasLeak || false,
        hasWaterFiltration: hasWaterFiltration || false,
        // Service fields
        serviceDescription: serviceDescription || null,
        // Tracking
        createdBy: createdBy || null,
        createdByName: createdByName || null,
        // Create appointment if provided
        appointment: appointment
          ? {
              create: {
                scheduledDate: new Date(appointment.scheduledDate),
                startTime: appointment.startTime,
                endTime: appointment.endTime,
                assignedTo: appointment.assignedTo,
                assignedToId: appointment.assignedToId,
                assignedRole: appointment.assignedRole,
                notes: appointment.notes || null,
              },
            }
          : undefined,
      },
      include: {
        customer: true,
        appointment: true,
      },
    });

    res.json(estimate);
  } catch (error) {
    console.error("Create estimate error:", error);
    res.status(500).json({ error: "Failed to create estimate" });
  }
});

// GET /api/crm/estimates/:id
router.get("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  try {
    const estimate = await prisma.estimate.findUnique({
      where: { id },
      include: {
        customer: true,
        appointment: true,
        followUps: { orderBy: { createdAt: "desc" } },
        convertedToJob: true,
      },
    });

    if (!estimate) {
      return res.status(404).json({ error: "Estimate not found" });
    }

    res.json(estimate);
  } catch (error) {
    console.error("Get estimate error:", error);
    res.status(500).json({ error: "Failed to load estimate" });
  }
});

// PUT /api/crm/estimates/:id
router.put("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const updateData = req.body;

  try {
    const estimate = await prisma.estimate.update({
      where: { id },
      data: updateData,
      include: { customer: true, appointment: true },
    });

    res.json(estimate);
  } catch (error) {
    console.error("Update estimate error:", error);
    res.status(500).json({ error: "Failed to update estimate" });
  }
});

// PUT /api/crm/estimates/:id/status
router.put("/:id/status", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { status, lostReason } = req.body;

  try {
    const data: any = { status };
    if (status === "lost") {
      data.lostAt = new Date();
      data.lostReason = lostReason;
    }

    const estimate = await prisma.estimate.update({
      where: { id },
      data,
      include: { customer: true },
    });

    res.json(estimate);
  } catch (error) {
    console.error("Update estimate status error:", error);
    res.status(500).json({ error: "Failed to update estimate" });
  }
});

// POST /api/crm/estimates/:id/convert
router.post("/:id/convert", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  try {
    const estimate = await prisma.estimate.findUnique({
      where: { id },
      include: { customer: true },
    });

    if (!estimate) {
      return res.status(404).json({ error: "Estimate not found" });
    }

    if (estimate.status === "converted") {
      return res.status(400).json({ error: "Estimate already converted" });
    }

    const jobNumber = `JOB-${Date.now().toString().slice(-8)}`;

    const job = await prisma.job.create({
      data: {
        jobNumber,
        customerId: estimate.customerId,
        estimateId: estimate.id,
        type: estimate.type,
        title: estimate.title,
        description: estimate.description || "",
        amount: estimate.amount || 0,
      },
    });

    await prisma.estimate.update({
      where: { id },
      data: { status: "converted" },
    });

    res.json({ job, message: "Estimate converted to job successfully" });
  } catch (error) {
    console.error("Convert estimate error:", error);
    res.status(500).json({ error: "Failed to convert estimate" });
  }
});

export default router;
