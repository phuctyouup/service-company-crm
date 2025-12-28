import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import fuzzball from "fuzzball";

const router = express.Router();

function generateMockEmbedding(): number[] {
  return Array.from({ length: 384 }, () => Math.random() * 2 - 1);
}

// Cosine similarity function
const cosineSim = (a: number[], b: number[]) => {
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const magA = Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  const magB = Math.sqrt(b.reduce((s, v) => s + v * v, 0));
  return dot / (magA * magB);
};

// Demo-friendly: keyword-based search when embeddings fail
function findBestChunkByKeywords(message: string, chunks: any[]): any {
  let bestChunk = null;
  let bestScore = 0;

  for (const chunk of chunks) {
    // Use fuzzy string matching on content
    const score = fuzzball.partial_ratio(
      message.toLowerCase(),
      chunk.content.toLowerCase()
    );
    
    if (score > bestScore) {
      bestScore = score;
      bestChunk = chunk;
    }
  }

  return { chunk: bestChunk, score: bestScore };
}

router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { message, customerId } = req.body;

  if (!message) return res.status(400).json({ error: "message required" });

  try {
    // Get knowledge chunks
    const chunks = await prisma.knowledgeChunk.findMany({
      where: { customerId },
      select: { id: true, content: true, embedding: true, source: true },
    });

    if (!chunks.length) {
      return res.json({
        response: "I don't have any information about your project yet. Once documents are uploaded and processed, I'll be able to answer your questions!",
        similarity: 0,
      });
    }

    let responseText = "";
    let similarity = 0;

    // Try embedding-based search first (will work poorly with mock embeddings)
    const embedding = generateMockEmbedding();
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

    // If embedding similarity is too low (mock embeddings), fall back to keyword search
    if (bestScore < 0.5) {
      const keywordResult = findBestChunkByKeywords(message, chunks);
      
      // Use keyword match if it's good enough
      if (keywordResult.score > 40) {
        responseText = keywordResult.chunk.content;
        similarity = keywordResult.score / 100; // Normalize to 0-1
      } else {
        // Try intent matching as last resort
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

        if (bestIntent && bestIntentScore > 50) {
          const responses = Array.isArray(bestIntent.responses)
            ? bestIntent.responses
            : [];
          responseText = String(
            responses[Math.floor(Math.random() * responses.length)]
          );
          similarity = bestIntentScore / 100;
        } else {
          responseText = "I'm not sure about that yet, but I'll learn soon.";
          similarity = 0;
        }
      }
    } else {
      // Embedding match was good
      responseText = bestChunk.content;
      similarity = bestScore;
    }

    // Log the conversation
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
