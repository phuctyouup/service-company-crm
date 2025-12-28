// apps/api/src/routes/customers/search.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();

// GET /api/customers/search?q=searchterm
router.get("/", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { q } = req.query;

  if (!q || typeof q !== "string" || q.length < 2) {
    return res.json([]);
  }

  try {
    const searchTerm = q.toLowerCase().trim();

    const customers = await prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { firstName: { contains: searchTerm, mode: "insensitive" } },
          { lastName: { contains: searchTerm, mode: "insensitive" } },
          { primaryPhone: { contains: searchTerm } },
          { email: { contains: searchTerm, mode: "insensitive" } },
          { serviceAddress: { contains: searchTerm, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        email: true,
        primaryPhone: true,
        secondaryPhone: true,
        preferredContact: true,
        serviceAddress: true,
        serviceCity: true,
        serviceState: true,
        serviceZip: true,
        billingAddress: true,
        billingCity: true,
        billingState: true,
        billingZip: true,
        billingSameAsService: true,
        isGated: true,
        gateType: true,
        gateInstructions: true,
        referralSource: true,
        estimates: {
          select: {
            id: true,
            estimateNumber: true,
            type: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        jobs: {
          select: {
            id: true,
            jobNumber: true,
            type: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
      take: 10,
      orderBy: { createdAt: "desc" },
    });

    res.json(customers);
  } catch (error) {
    console.error("Customer search error:", error);
    res.status(500).json({ error: "Failed to search customers" });
  }
});

export default router;
