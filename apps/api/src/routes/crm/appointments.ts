// apps/api/src/routes/crm/appointments.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// GET /api/crm/appointments
router.get("/", async (req, res) => {
  console.log("DEBUG: req.app.locals:", Object.keys(req.app.locals));
  console.log("DEBUG: prisma exists?", !!req.app.locals.prisma);

  const prisma: PrismaClient = req.app.locals.prisma;

  if (!prisma) {
    console.error("Prisma not initialized in app.locals");
    return res.status(500).json({ error: "Database not initialized" });
  }

  const { startDate, endDate, staffId, status } = req.query;

  try {
    const where: any = {};

    // Date range filter
    if (startDate && endDate) {
      where.scheduledDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    // Staff filter
    if (staffId) {
      where.assignedToId = staffId as string;
    }

    // Status filter
    if (status) {
      where.status = status as string;
    }

    const appointments = await prisma.EstimateAppointment.findMany({
      where,
      include: {
        estimate: {
          include: {
            customer: {
              select: {
                id: true,
                name: true,
                firstName: true,
                lastName: true,
                primaryPhone: true,
                secondaryPhone: true,
                email: true,
                serviceAddress: true,
                serviceCity: true,
                serviceState: true,
                serviceZip: true,
                isGated: true,
                gateType: true,
                gateInstructions: true,
              },
            },
          },
        },
      },
      orderBy: { scheduledDate: "asc" },
    });

    res.json(appointments);
  } catch (error) {
    console.error("Get appointments error:", error);
    res.status(500).json({ error: "Failed to load appointments" });
  }
});

// GET /api/crm/appointments/:id
router.get("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    const appointment = await prisma.estimateAppointment.findUnique({
      where: { id },
      include: {
        estimate: {
          include: {
            customer: true,
          },
        },
      },
    });

    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    res.json(appointment);
  } catch (error) {
    console.error("Get appointment error:", error);
    res.status(500).json({ error: "Failed to load appointment" });
  }
});

// PUT /api/crm/appointments/:id
router.put("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const {
    scheduledDate,
    startTime,
    endTime,
    assignedTo,
    assignedToId,
    status,
    notes,
  } = req.body;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    const updateData: any = {};

    if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);
    if (startTime) updateData.startTime = startTime;
    if (endTime) updateData.endTime = endTime;
    if (assignedTo) updateData.assignedTo = assignedTo;
    if (assignedToId) updateData.assignedToId = assignedToId;
    if (status) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;

    const appointment = await prisma.estimateAppointment.update({
      where: { id },
      data: updateData,
      include: {
        estimate: {
          include: {
            customer: true,
          },
        },
      },
    });

    res.json(appointment);
  } catch (error) {
    console.error("Update appointment error:", error);
    res.status(500).json({ error: "Failed to update appointment" });
  }
});

// DELETE /api/crm/appointments/:id
router.delete("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    await prisma.estimateAppointment.delete({
      where: { id },
    });

    res.json({ message: "Appointment deleted successfully" });
  } catch (error) {
    console.error("Delete appointment error:", error);
    res.status(500).json({ error: "Failed to delete appointment" });
  }
});

// PUT /api/crm/appointments/:id/complete
router.put("/:id/complete", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { notes } = req.body;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    const appointment = await prisma.estimateAppointment.update({
      where: { id },
      data: {
        status: "completed",
        notes: notes || undefined,
      },
      include: {
        estimate: {
          include: {
            customer: true,
          },
        },
      },
    });

    res.json(appointment);
  } catch (error) {
    console.error("Complete appointment error:", error);
    res.status(500).json({ error: "Failed to complete appointment" });
  }
});

// PUT /api/crm/appointments/:id/cancel
router.put("/:id/cancel", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { reason } = req.body;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    const appointment = await prisma.estimateAppointment.update({
      where: { id },
      data: {
        status: "cancelled",
        notes: reason || "Cancelled",
      },
      include: {
        estimate: {
          include: {
            customer: true,
          },
        },
      },
    });

    res.json(appointment);
  } catch (error) {
    console.error("Cancel appointment error:", error);
    res.status(500).json({ error: "Failed to cancel appointment" });
  }
});

// GET /api/crm/appointments/conflicts/check
router.get("/conflicts/check", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { staffId, date, startTime, endTime, excludeId } = req.query;

  if (!prisma) {
    return res.status(500).json({ error: "Database not initialized" });
  }

  try {
    const where: any = {
      assignedToId: staffId as string,
      scheduledDate: new Date(date as string),
      status: { not: "cancelled" },
    };

    if (excludeId) {
      where.id = { not: excludeId as string };
    }

    const appointments = await prisma.estimateAppointment.findMany({
      where,
      select: {
        id: true,
        startTime: true,
        endTime: true,
      },
    });

    // Check for time conflicts
    const hasConflict = appointments.some((apt) => {
      const aptStart = timeToMinutes(apt.startTime);
      const aptEnd = timeToMinutes(apt.endTime);
      const newStart = timeToMinutes(startTime as string);
      const newEnd = timeToMinutes(endTime as string);

      return newStart < aptEnd && newEnd > aptStart;
    });

    res.json({
      hasConflict,
      conflicts: hasConflict ? appointments : [],
    });
  } catch (error) {
    console.error("Check conflicts error:", error);
    res.status(500).json({ error: "Failed to check conflicts" });
  }
});

// Helper function to convert time to minutes
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export default router;
0;
