import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import multer from "multer";
import * as crypto from "crypto";
import * as path from "path";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Helper to hash passwords
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// GET existing customer
router.get("/:customerId", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId } = req.params;

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        orders: true,
        documents: {
          select: {
            id: true,
            title: true,
            type: true,
            uploadedAt: true,
            s3Key: true,
          },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    const workHistory = customer.workHistory as any;

    const safeCustomer = {
      id: customer.id,
      name: customer.firstName?.trim() || "Valued Customer",
      email: customer.email || "",
      workHistory: {
        address: workHistory?.serviceAddress || "",
        phone: workHistory?.primaryPhone || "",
        projectType: workHistory?.projectType || "project",
      },
      orders: customer.orders.map((order) => {
        const tasks = order.tasks as any;

        return {
          id: order.id,
          status: String(order.status || "Pending").trim(),
          contractNumber: order.contractNumber || 0,
          division: order.division || undefined,
          tasks: Array.isArray(tasks) ? tasks : [],
        };
      }),
      documents: customer.documents || [],
    };

    res.json(safeCustomer);
  } catch (error) {
    console.error("Error fetching customer:", error);
    res.status(500).json({
      error: "Failed to fetch customer data",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// POST create new customer with documents
router.post("/", upload.any(), async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const {
      name,
      email,
      password,
      role,
      workHistory,
      documentsMetadata,
      firstName,
      lastName,
      primaryPhone,
      secondaryPhone,
      preferredContact,
      serviceAddress,
      serviceCity,
      serviceState,
      serviceZip,
      billingAddress,
      billingCity,
      billingState,
      billingZip,
      billingSameAsService,
      isGated,
      gateType,
      gateInstructions,
      referralSource,
      initialRequest,
    } = req.body;

    const files = req.files as Express.Multer.File[];

    if (!name) {
      return res.status(400).json({ error: "Customer name is required" });
    }

    // Parse JSON fields
    const parsedWorkHistory = workHistory ? JSON.parse(workHistory) : null;
    const parsedDocsMetadata = documentsMetadata
      ? JSON.parse(documentsMetadata)
      : [];

    // Create customer with optional user account in transaction
    const result = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;

      // If password provided, create a User account
      if (password && email) {
        const hashedPassword = hashPassword(password);
        const user = await tx.user.create({
          data: {
            email: email.toLowerCase().trim(),
            passwordHash: hashedPassword,
            role: role || "customer",
          },
        });
        userId = user.id;
      }

      // Create customer FIRST (before file uploads need customer.id)
      const customer = await tx.customer.create({
        data: {
          name,
          firstName: firstName || null,
          lastName: lastName || null,
          email: email || null,
          primaryPhone: primaryPhone || null,
          secondaryPhone: secondaryPhone || null,
          preferredContact: preferredContact || "phone",
          serviceAddress: serviceAddress || null,
          serviceCity: serviceCity || null,
          serviceState: serviceState || null,
          serviceZip: serviceZip || null,
          billingAddress: billingAddress || null,
          billingCity: billingCity || null,
          billingState: billingState || null,
          billingZip: billingZip || null,
          billingSameAsService:
            billingSameAsService !== undefined ? billingSameAsService : true,
          isGated: isGated || false,
          gateType: gateType || null,
          gateInstructions: gateInstructions || null,
          referralSource: referralSource || null,
          role: role || "customer",
          workHistory: parsedWorkHistory,
          userId,
        },
      });

      // Upload files to MinIO and create document records
      const uploadedDocs = [];

      if (files && files.length > 0) {
        // Import minio dynamically or use your existing minio setup
        const { minioClient, BUCKET_NAME } = await import("@app/shared/minio");

        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const metadata = parsedDocsMetadata[i] || {};

          // Generate unique S3 key - NOW customer.id exists!
          const fileExt = path.extname(file.originalname);
          const s3Key = `customers/${customer.id}/${Date.now()}-${crypto
            .randomBytes(8)
            .toString("hex")}${fileExt}`;

          // Upload to MinIO
          await minioClient.putObject(
            BUCKET_NAME,
            s3Key,
            file.buffer,
            file.size,
            {
              "Content-Type": file.mimetype,
              "original-filename": file.originalname,
            }
          );

          // Create document record
          const doc = await tx.document.create({
            data: {
              customerId: customer.id,
              title: metadata.title || file.originalname,
              s3Key,
              mimeType: file.mimetype,
              type: metadata.type || "other",
            },
          });

          uploadedDocs.push(doc);
        }
      }

      return { customer, documents: uploadedDocs };
    });

    res.json({
      success: true,
      customerId: result.customer.id,
      id: result.customer.id,
      name: result.customer.name,
      email: result.customer.email,
      documentsCreated: result.documents.length,
      hasUserAccount: !!result.customer.userId,
    });
  } catch (error: any) {
    console.error("Error creating customer:", error);

    if (error.code === "P2002") {
      return res.status(400).json({ error: "Email already exists" });
    }

    res.status(500).json({
      error: "Failed to create customer",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// PUT update customer
router.put("/:customerId", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId } = req.params;
  const {
    name,
    email,
    workHistory,
    firstName,
    lastName,
    primaryPhone,
    secondaryPhone,
    preferredContact,
    serviceAddress,
    serviceCity,
    serviceState,
    serviceZip,
    billingAddress,
    billingCity,
    billingState,
    billingZip,
    billingSameAsService,
    isGated,
    gateType,
    gateInstructions,
    referralSource,
  } = req.body;

  try {
    const customer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        name: name || undefined,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        email: email || undefined,
        primaryPhone: primaryPhone || undefined,
        secondaryPhone: secondaryPhone || undefined,
        preferredContact: preferredContact || undefined,
        serviceAddress: serviceAddress || undefined,
        serviceCity: serviceCity || undefined,
        serviceState: serviceState || undefined,
        serviceZip: serviceZip || undefined,
        billingAddress: billingAddress || undefined,
        billingCity: billingCity || undefined,
        billingState: billingState || undefined,
        billingZip: billingZip || undefined,
        billingSameAsService:
          billingSameAsService !== undefined ? billingSameAsService : undefined,
        isGated: isGated !== undefined ? isGated : undefined,
        gateType: gateType || undefined,
        gateInstructions: gateInstructions || undefined,
        referralSource: referralSource || undefined,
        workHistory: workHistory || undefined,
      },
    });

    res.json({ success: true, customer });
  } catch (error) {
    console.error("Error updating customer:", error);
    res.status(500).json({ error: "Failed to update customer" });
  }
});

export default router;
