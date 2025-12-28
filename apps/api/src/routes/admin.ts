// apps/api/src/routes/admin.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// GET /api/admin/stats - Dashboard statistics
router.get("/stats", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    // Get counts in parallel
    const [
      totalCustomers,
      totalDocuments,
      totalOrders,
      totalChecklists,
      recentCustomers,
      recentDocuments,
      activeOrders,
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.document.count(),
      prisma.order.count(),
      prisma.customerChecklist.count(),

      // Recent customers (last 7 days)
      prisma.customer.findMany({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      }),

      // Recent documents
      prisma.document.findMany({
        take: 5,
        orderBy: { uploadedAt: "desc" },
        include: {
          customer: {
            select: { name: true },
          },
        },
      }),

      // Active orders
      prisma.order.findMany({
        where: {
          status: {
            in: ["in-progress", "pending"],
          },
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          customer: {
            select: { name: true },
          },
        },
      }),
    ]);

    res.json({
      stats: {
        totalCustomers,
        totalDocuments,
        totalOrders,
        totalChecklists,
      },
      recentCustomers,
      recentDocuments,
      activeOrders,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({ error: "Failed to load dashboard stats" });
  }
});

// GET /api/admin/customers - List all customers with pagination
router.get("/customers", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const search = req.query.search as string;

  try {
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: {
              documents: true,
              orders: true,
            },
          },
        },
      }),
      prisma.customer.count({ where }),
    ]);

    res.json({
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("List customers error:", error);
    res.status(500).json({ error: "Failed to load customers" });
  }
});

// GET /api/admin/customers/:id - Get single customer details
router.get("/customers/:id", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  try {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        documents: {
          orderBy: { uploadedAt: "desc" },
        },
        orders: {
          orderBy: { createdAt: "desc" },
        },
        user: {
          select: {
            email: true,
            role: true,
          },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    res.json(customer);
  } catch (error) {
    console.error("Get customer error:", error);
    res.status(500).json({ error: "Failed to load customer" });
  }
});

export default router;
