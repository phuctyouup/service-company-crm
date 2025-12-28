// apps/worker/src/chatbot/nlp.ts
import fuzzball from "fuzzball";
import { prisma } from "./prisma";
import intents from "./intents.json";
import type { Buffer } from "node:buffer";

// ────────────────────────────────
// 1. Local intent matching (intents.json)
// ────────────────────────────────
type LocalIntent = {
  tag?: string | null;
  patterns: string[];
  responses: string[];
};

function localIntentMatch(message: string): {
  response?: string;
  score?: number;
} {
  const flatIntents: LocalIntent[] = Object.values(intents).flatMap(
    (g: any) => g.intents || []
  );
  let best = { response: undefined as string | undefined, score: 0 };

  for (const intent of flatIntents) {
    for (const pattern of intent.patterns) {
      const score = fuzzball.token_set_ratio(
        message.toLowerCase(),
        pattern.toLowerCase()
      );
      if (score > best.score) {
        best = {
          response:
            intent.responses[
              Math.floor(Math.random() * intent.responses.length)
            ],
          score,
        };
      }
    }
  }

  return best.score >= 20 ? { response: best.response, score: best.score } : {};
}

// ────────────────────────────────
// 2. DB intent matching
// ────────────────────────────────
export async function findIntentInDB(message: string) {
  const intents = await prisma.intent.findMany();
  let bestScore = {
    intent: null as any,
    score: 0,
    response: undefined as string | undefined,
  };

  for (const intent of intents) {
    const patterns: string[] = (intent.patterns as any) || [];
    for (const pattern of patterns) {
      const score = fuzzball.token_set_ratio(
        message.toLowerCase(),
        pattern.toLowerCase()
      );
      if (score > bestScore.score) {
        bestScore = {
          intent,
          score,
          response: (intent.responses as any)[
            Math.floor(Math.random() * (intent.responses as any).length)
          ],
        };
      }
    }
  }

  if (bestScore.score >= 30) {
    return { response: bestScore.response, score: bestScore.score };
  }

  // Fallback to local intents.json
  return localIntentMatch(message);
}

// ────────────────────────────────
// 3. Safe PDF parser
// ────────────────────────────────
async function safeParsePdf(buffer?: Buffer | null): Promise<string> {
  if (!buffer || buffer.length === 0) return "No PDF attached.";

  try {
    const pdfParse = require("pdf-parse");
    const data = await pdfParse(buffer);
    return data.text.trim() || "PDF was empty.";
  } catch (err: any) {
    console.error("PDF parse error:", err.message);
    return "Could not read the PDF (corrupted or protected).";
  }
}

// ────────────────────────────────
// 4. MAIN HANDLER – this is what chat.ts calls
// ────────────────────────────────
export async function handleCustomerMessage(
  message: string,
  context: {
    customerId?: string;
    pdfBuffer?: Buffer | null;
  } = {}
) {
  try {
    // 1. Try DB + local intents first
    const intentResult = await findIntentInDB(message);
    if (intentResult.response) {
      return { response: intentResult.response, sources: ["intent"] };
    }

    // 2. PDF flow if message mentions document stuff
    const lower = message.toLowerCase();
    const pdfTriggers = [
      "pdf",
      "invoice",
      "document",
      "attachment",
      "file",
      "receipt",
      "statement",
    ];
    if (pdfTriggers.some((t) => lower.includes(t))) {
      const pdfText = await safeParsePdf(context.pdfBuffer);

      if (pdfText.startsWith("No PDF") || pdfText.includes("Could not read")) {
        return {
          response: `${pdfText} Please upload the file or ask without it.`,
          sources: ["pdf"],
        };
      }

      const preview = pdfText.slice(0, 600).replace(/\n+/g, " ").trim();
      return {
        response: `From your PDF:\n\n"${preview}..."\n\nWhat specifically do you want to know?`,
        sources: ["pdf"],
      };
    }

    // 3. Final fallback
    return {
      response:
        "I'm not sure how to help with that yet. Try asking about your orders or upload a PDF if it's document-related!",
      sources: ["fallback"],
    };
  } catch (error: any) {
    console.error("Betty handler crashed:", error);
    return {
      response: "Something went wrong on my side – trying again in a sec!",
      sources: ["error"],
    };
  }
}
