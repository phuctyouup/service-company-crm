// apps/api/src/routes/crm/staff.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// GET /api/crm/staff
router.get("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { role, active } = req.query;

  try {
    const where: any = {};
    if (role) where.role = role;
    if (active !== undefined) where.active = active === "true";

    const staff = await prisma.staff.findMany({
      where,
      orderBy: { name: "asc" },
    });

    res.json(staff);
  } catch (error) {
    console.error("Get staff error:", error);
    res.status(500).json({ error: "Failed to load staff" });
  }
});

// POST /api/crm/staff
router.post("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { name, role, email, phone, color, workingHours } = req.body;

  try {
    const staff = await prisma.staff.create({
      data: {
        name,
        role, // "salesman" or "service_tech"
        email: email || null,
        phone: phone || null,
        color: color || "#3B82F6",
        workingHours: workingHours || null,
      },
    });

    res.json(staff);
  } catch (error) {
    console.error("Create staff error:", error);
    res.status(500).json({ error: "Failed to create staff member" });
  }
});

// PUT /api/crm/staff/:id
router.put("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { name, role, email, phone, color, active, workingHours } = req.body;

  try {
    const staff = await prisma.staff.update({
      where: { id },
      data: {
        name: name || undefined,
        role: role || undefined,
        email: email || undefined,
        phone: phone || undefined,
        color: color || undefined,
        active: active !== undefined ? active : undefined,
        workingHours: workingHours || undefined,
      },
    });

    res.json(staff);
  } catch (error) {
    console.error("Update staff error:", error);
    res.status(500).json({ error: "Failed to update staff member" });
  }
});

// DELETE /api/crm/staff/:id (soft delete - set active to false)
router.delete("/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  try {
    const staff = await prisma.staff.update({
      where: { id },
      data: { active: false },
    });

    res.json({ message: "Staff member deactivated", staff });
  } catch (error) {
    console.error("Delete staff error:", error);
    res.status(500).json({ error: "Failed to delete staff member" });
  }
});

// GET /api/crm/staff/:id/availability
router.get("/:id/availability", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { startDate, endDate } = req.query;

  try {
    const where: any = { staffId: id };

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const availability = await prisma.staffAvailability.findMany({
      where,
      orderBy: { date: "asc" },
    });

    res.json(availability);
  } catch (error) {
    console.error("Get availability error:", error);
    res.status(500).json({ error: "Failed to load availability" });
  }
});

// POST /api/crm/staff/:id/availability
router.post("/:id/availability", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;
  const { date, available, reason, startTime, endTime } = req.body;

  try {
    const availability = await prisma.staffAvailability.upsert({
      where: {
        staffId_date: {
          staffId: id,
          date: new Date(date),
        },
      },
      update: {
        available,
        reason: reason || null,
        startTime: startTime || null,
        endTime: endTime || null,
      },
      create: {
        staffId: id,
        date: new Date(date),
        available,
        reason: reason || null,
        startTime: startTime || null,
        endTime: endTime || null,
      },
    });

    res.json(availability);
  } catch (error) {
    console.error("Create availability error:", error);
    res.status(500).json({ error: "Failed to set availability" });
  }
});

export default router;
