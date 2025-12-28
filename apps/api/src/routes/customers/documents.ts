// apps/api/src/routes/customers/documents.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import multer from "multer";
import * as crypto from "crypto";
import * as path from "path";
import {
  minioClient,
  CUSTOMER_DOCUMENTS_BUCKET,
  getPresignedUrl,
  deleteFile,
} from "@app/shared/minio";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ✅ NEW ROUTE - GET /api/customers/documents (for logged-in user)
router.get("/documents", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  
  // Check session OR dev auto-login
  const devUser = (req as any).user;
  const sessionEmail = req.session?.email;
  const email = devUser?.email || sessionEmail;
  
  if (!email) {
    console.log('❌ No authentication');
    return res.status(401).json({ error: "Not authenticated" });
  }

  console.log(`📄 Fetching documents for: ${email}`);

  try {
    const customer = await prisma.customer.findFirst({
      where: { email: email.toLowerCase().trim() }
    });

    if (!customer) {
      console.log(`❌ No customer: ${email}`);
      return res.status(404).json({ error: "Customer not found" });
    }

    console.log(`✅ Customer found: ${customer.id}`);

    const documents = await prisma.document.findMany({
      where: { customerId: customer.id },
      orderBy: { uploadedAt: "desc" },
      select: {
        id: true,
        title: true,
        type: true,
        s3Key: true,
        mimeType: true,
        uploadedAt: true,
        createdAt: true
      }
    });

    console.log(`✅ Returning ${documents.length} docs`);
    res.json(documents);
    
  } catch (err: any) {
    console.error('❌ Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:customerId/documents - List all documents for a customer
router.get("/:customerId/documents", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId } = req.params;

  try {
    const documents = await prisma.document.findMany({
      where: { customerId },
      orderBy: { uploadedAt: "desc" },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json(documents);
  } catch (error) {
    console.error("Get documents error:", error);
    res.status(500).json({ error: "Failed to load documents" });
  }
});

// POST /api/customers/:customerId/documents - Upload new documents
router.post(
  "/:customerId/documents",
  upload.array("files", 10),
  async (req, res) => {
    const prisma: PrismaClient = req.app.locals.prisma;
    const { customerId } = req.params;
    const { documentTypes, documentTitles } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No files provided" });
    }

    try {
      // Verify customer exists
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
      });

      if (!customer) {
        return res.status(404).json({ error: "Customer not found" });
      }

      // Parse metadata arrays
      const types = documentTypes ? JSON.parse(documentTypes) : [];
      const titles = documentTitles ? JSON.parse(documentTitles) : [];

      const uploadedDocs = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Generate unique S3 key
        const fileExt = path.extname(file.originalname);
        const s3Key = `customers/${customerId}/${Date.now()}-${crypto
          .randomBytes(8)
          .toString("hex")}${fileExt}`;

        // Upload to MinIO
        await minioClient.putObject(
          CUSTOMER_DOCUMENTS_BUCKET,
          s3Key,
          file.buffer,
          file.size,
          {
            "Content-Type": file.mimetype,
            "original-filename": file.originalname,
          }
        );

        // Create document record
        const doc = await prisma.document.create({
          data: {
            customerId,
            title: titles[i] || file.originalname,
            s3Key,
            mimeType: file.mimetype,
            type: types[i] || "other",
          },
        });

        uploadedDocs.push(doc);
      }

      res.json({
        success: true,
        documents: uploadedDocs,
        count: uploadedDocs.length,
      });
    } catch (error) {
      console.error("Upload documents error:", error);
      res.status(500).json({ error: "Failed to upload documents" });
    }
  }
);

// GET /api/customers/:customerId/documents/:documentId/download - Get download URL
router.get("/:customerId/documents/:documentId/download", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, documentId } = req.params;

  try {
    const document = await prisma.document.findFirst({
      where: {
        id: documentId,
        customerId,
      },
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Generate presigned URL (valid for 1 hour)
    const url = await getPresignedUrl(
      CUSTOMER_DOCUMENTS_BUCKET,
      document.s3Key,
      3600
    );

    res.json({
      url,
      title: document.title,
      mimeType: document.mimeType,
    });
  } catch (error) {
    console.error("Download document error:", error);
    res.status(500).json({ error: "Failed to generate download URL" });
  }
});

// DELETE /api/customers/:customerId/documents/:documentId - Delete document
router.delete("/:customerId/documents/:documentId", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, documentId } = req.params;

  try {
    const document = await prisma.document.findFirst({
      where: {
        id: documentId,
        customerId,
      },
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Delete from MinIO
    await deleteFile(CUSTOMER_DOCUMENTS_BUCKET, document.s3Key);

    // Delete knowledge chunks associated with this document
    await prisma.knowledgeChunk.deleteMany({
      where: { documentId },
    });

    // Delete document record
    await prisma.document.delete({
      where: { id: documentId },
    });

    res.json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    console.error("Delete document error:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
});

// PUT /api/customers/:customerId/documents/:documentId - Update document metadata
router.put("/:customerId/documents/:documentId", async (req, res) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, documentId } = req.params;
  const { title, type } = req.body;

  try {
    const document = await prisma.document.update({
      where: {
        id: documentId,
        customerId,
      },
      data: {
        title: title || undefined,
        type: type || undefined,
      },
    });

    res.json({
      success: true,
      document,
    });
  } catch (error) {
    console.error("Update document error:", error);
    res.status(500).json({ error: "Failed to update document" });
  }
});

export default router;
