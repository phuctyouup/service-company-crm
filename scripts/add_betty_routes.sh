#!/usr/bin/env bash
set -e

echo "📦 Setting up Betty chatbot routes..."

# Base paths
API_DIR="apps/api/src"
ROUTES_DIR="$API_DIR/routes/betty"

# Create folder if missing
mkdir -p "$ROUTES_DIR"

# -------------------------------
# chat.ts
# -------------------------------
cat > "$ROUTES_DIR/chat.ts" <<'EOF'
import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { HfInference } from "@huggingface/inference";
import fuzzball from "fuzzball";

const router = express.Router();
const hf = new HfInference(process.env.HF_ACCESS_TOKEN);

router.post("/", async (req: Request, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { message, customerId } = req.body;

  if (!message) return res.status(400).json({ error: "message required" });

  try {
    // 1️⃣ Embed incoming message
    const embed = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: message,
    });
    const embedding = Array.isArray(embed[0]) ? embed[0] : embed;

    // 2️⃣ Search KnowledgeChunks
    const chunks = await prisma.knowledgeChunk.findMany({
      where: { customerId },
      select: { id: true, content: true, embedding: true },
    });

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
      // Fallback to Intent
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

    // Log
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
EOF

# -------------------------------
# train.ts
# -------------------------------
cat > "$ROUTES_DIR/train.ts" <<'EOF'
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
EOF

# -------------------------------
# Update server.ts
# -------------------------------
SERVER_FILE="$API_DIR/server.ts"

if ! grep -q "betty/chat" "$SERVER_FILE"; then
  echo "🧩 Adding Betty route imports to server.ts..."
  sed -i '/import authRoutes/a \
import bettyChatRoutes from "./routes/betty/chat";\
import bettyTrainRoutes from "./routes/betty/train";' "$SERVER_FILE"

  sed -i '/app.use(.*authRoutes.*);/a \
app.use("/api/betty/chat", bettyChatRoutes);\
app.use("/api/betty/train", bettyTrainRoutes);' "$SERVER_FILE"
fi

echo "✅ Betty chatbot routes installed successfully!"
EOF

---

