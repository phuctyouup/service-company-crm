import express, { Request, Response } from "express";
import { HfInference } from "@huggingface/inference";
import { PrismaClient } from "@prisma/client";
import fuzzball from "fuzzball";

const router = express.Router();

// use new Hugging Face Inference Providers endpoint
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY, {
  baseUrl: "https://router.huggingface.co/hf-inference"
});

router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { message, customerId } = req.body;

  if (!message) return res.status(400).json({ error: "message required" });

  try {
    // Generate embedding using the new Inference Providers API
   let embedding: number[];
try {
  const result = await hf.featureExtraction({
  model: "thenlper/gte-small",
  inputs: message
});

  embedding = Array.isArray(result[0]) ? result[0] : result;
} catch (err) {
  console.error("❌ Hugging Face API failed, fallback to random embedding:", err);
  embedding = Array.from({ length: 384 }, () => Math.random());
}

    // Search KnowledgeChunks
    const chunks = await prisma.knowledgeChunk.findMany({
      where: { customerId },
      select: { id: true, content: true, embedding: true },
    });

    if (!chunks.length) {
      return res.json({ response: "No knowledge base found for this customer.", similarity: 0 });
    }

    const cosineSim = (a: number[], b: number[]) => {
      const dot = a.reduce((s, v, i) => s + v * b[i], 0);
      const magA = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
      const magB = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
      return dot / (magA * magB);
    };

    let bestChunk: any = null;
    let bestScore = 0;

    for (const chunk of chunks) {
      if (!chunk.embedding) continue;
      const score = cosineSim(embedding, chunk.embedding);
      if (score > bestScore) {
        bestScore = score;
        bestChunk = chunk;
      }
    }

    let responseText = "";
    let similarity = bestScore;

    if (bestChunk && bestScore > 0.8) {
      responseText = bestChunk.content;
    } else {
      // Intent-based fallback
      const intents = await prisma.intent.findMany();
      let bestIntent: any = null;
      let bestIntentScore = 0;

      for (const intent of intents) {
        const patterns: string[] = intent.patterns || [];
        for (const pattern of patterns) {
          const score = fuzzball.partial_ratio(message, pattern);
          if (score > bestIntentScore) {
            bestIntentScore = score;
            bestIntent = intent;
          }
        }
      }

      if (bestIntent && bestIntentScore > 70) {
        const responses: string[] = bestIntent.responses || [];
        responseText = responses[Math.floor(Math.random() * responses.length)];
      } else {
        responseText = "I’m not sure about that yet, but I’ll learn soon.";
      }
    }

    await prisma.chatLog.create({
      data: {
        userMessage: message,
        botResponse: responseText,
        similarity,
      },
    });

    res.json({ response: responseText, similarity });
  } catch (err: any) {
    console.error("Chat error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
