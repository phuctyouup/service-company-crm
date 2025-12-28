import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const router = express.Router();

function generateMockEmbedding(): number[] {
  return Array.from({ length: 384 }, () => Math.random() * 2 - 1);
}

// POST /betty/train - Store knowledge chunk with embedding
router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, text, source } = req.body;

  // ✅ Validate required fields
  if (!text) {
    return res.status(400).json({ error: "text required" });
  }
  if (!customerId) {
    return res.status(400).json({ error: "customerId required" });
  }

  try {
    // ✅ Use mock embedding
    const embedding = generateMockEmbedding();

    // ✅ Verify customer exists
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      return res.status(404).json({ error: "Customer not found" });
    }

    // ✅ Store the chunk
    const chunk = await prisma.knowledgeChunk.create({
      data: {
        content: text,
        embedding,
        source: source || "manual",
        customerId,
      },
    });

    console.log(`✅ Trained chunk ${chunk.id} for customer ${customerId}`);  // ✅ Fixed console.log syntax

    res.json({
      success: true,
      chunk: {
        id: chunk.id,
        content: chunk.content,
        source: chunk.source,
        embeddingLength: embedding.length,
      },
    });
  } catch (err: any) {
    console.error("❌ Train error:", err);
    res.status(500).json({
      error: "Failed to train chunk",
      details: err.message,
    });
  }
});

export default router;
