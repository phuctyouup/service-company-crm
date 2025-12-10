import express, { Request, Response } from "express";
import { HfInference } from "@huggingface/inference";
import { PrismaClient } from "@prisma/client";
import fuzzball from "fuzzball";

const router = express.Router();
const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { message, customerId } = req.body;

  if (!message) return res.status(400).json({ error: "message required" });

  try {
    let embedding: number[] = [];

    // ✅ Get embedding from Hugging Face
    try {
      const result = await hf.featureExtraction({
        model: "thenlper/gte-small",
        inputs: message
      });
      embedding = Array.isArray(result) ? result : [];
    } catch (err) {
      console.error("❌ Hugging Face API failed:", err);
      embedding = Array.from({ length: 384 }, () => Math.random());
    }

    // ✅ Find knowledge chunks
    const chunks = await prisma.knowledgeChunk.findMany({
      where: { customerId },
      select: { id: true, content: true, embedding: true },
    });

    if (!chunks.length) {
      return res.json({ response: "No knowledge base found for this customer.", similarity: 0 });
    }

    // ✅ Cosine similarity function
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
      const chunkEmbed = chunk.embedding as any;
      const embedArray = Array.isArray(chunkEmbed) ? chunkEmbed : [];
      const score = cosineSim(embedding, embedArray);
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
      const intents = await prisma.intent.findMany();
      let bestIntent: any = null;
      let bestIntentScore = 0;

      for (const intent of intents) {
        const patterns = Array.isArray(intent.patterns) ? intent.patterns : [];
        for (const pattern of patterns) {
          const score = fuzzball.partial_ratio(message, String(pattern));
          if (score > bestIntentScore) {
            bestIntentScore = score;
            bestIntent = intent;
          }
        }
      }

      if (bestIntent && bestIntentScore > 70) {
        const responses = Array.isArray(bestIntent.responses) ? bestIntent.responses : [];
        responseText = String(responses[Math.floor(Math.random() * responses.length)]);
      } else {
        responseText = "I'm not sure about that yet, but I'll learn soon.";
      }
    }

    // ✅ Fixed: Added closing parenthesis
    await prisma.chatLog.create({
      data: {
        userMessage: message,
        botResponse: responseText,
        similarity,
      },
    });

    res.json({ response: responseText, similarity });

  } catch (err: any) {
    // ✅ Fixed: Proper try-catch structure
    console.error("Chat error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
