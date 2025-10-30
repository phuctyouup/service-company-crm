import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { HfInference } from "@huggingface/inference";

const router = express.Router();
const hf = new HfInference(process.env.HF_ACCESS_TOKEN);

router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { customerId, text, source } = req.body;

  if (!text) return res.status(400).json({ error: "text required" });

  try {
    const embed = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: text,
    });
    const embedding = Array.isArray(embed[0]) ? embed[0] : embed;

    const chunk = await prisma.knowledgeChunk.create({
      data: {
        content: text,
        embedding,
        source: source || "manual",
        customerId,
      },
    });

    res.json({ success: true, chunk });
  } catch (err: any) {
    console.error("Train error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
