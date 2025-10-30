import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { PrismaClient } from "@prisma/client";
import { jobQueue, minioClient } from "@app/shared";

const router = Router();

// Configure multer for temporary file storage
const upload = multer({
  dest: '/tmp/uploads',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept PDFs, images, and common document types
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, images, and documents allowed.'));
    }
  }
});

/**
 * GET /api/portal/documents
 * List all documents for a customer
 */
router.get("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId } = req.query;

  if (!customerId) {
    return res.status(400).json({ error: "customerId required" });
  }

  try {
    const documents = await prisma.document.findMany({
      where: { customerId: customerId as string },
      orderBy: { uploadedAt: 'desc' },
      select: {
        id: true,
        title: true,
        type: true,
        mimeType: true,
        uploadedAt: true,
        s3Key: true
      }
    });

    // Generate presigned URLs for each document
    const documentsWithUrls = await Promise.all(
      documents.map(async (doc) => {
        try {
          const url = await minioClient.presignedGetObject(
            'documents',
            doc.s3Key,
            3600 // 1 hour expiry
          );
          return { ...doc, downloadUrl: url };
        } catch (error) {
          console.error(`Failed to generate URL for ${doc.id}:`, error);
          return { ...doc, downloadUrl: null };
        }
      })
    );

    res.json({ documents: documentsWithUrls });
  } catch (err: any) {
    console.error("Error fetching documents:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/portal/documents/upload
 * Upload a new document
 */
router.post("/upload", upload.single('file'), async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, title, type } = req.body;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  if (!customerId) {
    return res.status(400).json({ error: "customerId required" });
  }

  try {
    // Generate unique S3 key
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const s3Key = `${customerId}/${timestamp}-${file.originalname}`;

    // Upload to MinIO
    await minioClient.fPutObject(
      'documents',
      s3Key,
      file.path,
      {
        'Content-Type': file.mimetype,
        'x-customer-id': customerId,
      }
    );

    console.log(`✅ Uploaded to MinIO: ${s3Key}`);

    // Create document record in database
    const document = await prisma.document.create({
      data: {
        customerId,
        title: title || file.originalname,
        s3Key,
        mimeType: file.mimetype,
        type: type || 'general',
      }
    });

    // If it's a PDF, enqueue parsing job
    if (file.mimetype === 'application/pdf') {
      await jobQueue.add('parse-pdf', {
        documentId: document.id,
        path: file.path,
        customerId,
      });
      console.log(`📋 Enqueued PDF parsing for document ${document.id}`);
    }

    // Clean up temp file
    await fs.unlink(file.path).catch(err => 
      console.error('Failed to delete temp file:', err)
    );

    res.json({
      success: true,
      document: {
        id: document.id,
        title: document.title,
        type: document.type,
        uploadedAt: document.uploadedAt
      }
    });

  } catch (err: any) {
    console.error("Upload error:", err);
    
    // Clean up temp file on error
    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }
    
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/portal/documents/:id
 * Delete a document
 */
router.delete("/:id", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { id } = req.params;

  try {
    // Get document
    const document = await prisma.document.findUnique({
      where: { id }
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // Delete from MinIO
    await minioClient.removeObject('documents', document.s3Key);
    console.log(`🗑️  Deleted from MinIO: ${document.s3Key}`);

    // Delete from database (cascades to chunks)
    await prisma.document.delete({
      where: { id }
    });

    res.json({ success: true });
  } catch (err: any) {
    console.error("Delete error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
