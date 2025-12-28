//apps/worker/src/chatbot/index.ts
import { handleCustomerMessage } from "./nlp";
import { getRelevantChunksByEmbedding } from "./knowledgeBase";
import { prisma } from "./prisma";

export async function askBetty(question: string, customerId?: string | null) {
  // 1) Check staff-curated intents or local intents
  const intent = await handleCustomerMessage(question);
  if (intent && (intent as any).response) {
    // log and return
    const response = (intent as any).response;
    await prisma.chatLog.create({
      data: {
        userMessage: question,
        botResponse: response,
        similarity: (intent as any).score ?? 1,
      },
    });
    return { source: "intent", response };
  }

  // 2) Search customer-specific chunks first
  if (customerId) {
    const customerChunks = await prisma.knowledgeChunk.findMany({
      where: { customerId, archived: false },
    });
    if (customerChunks.length > 0) {
      // compute embeddings match via getRelevantChunksByEmbedding convenience
      const matched = await getRelevantChunksByEmbedding(question, 3);
      if (matched && matched.length) {
        const best = matched[0];
        const response = best.content.slice(0, 800);
        await prisma.chatLog.create({
          data: {
            userMessage: question,
            botResponse: response,
            similarity: best.similarity ?? 40,
          },
        });
        return { source: best.source || "document", response };
      }
    }
  }

  // 3) Global knowledge chunks
  const matched = await getRelevantChunksByEmbedding(question, 3);
  if (matched && matched.length) {
    const best = matched[0];
    const response = best.content.slice(0, 800);
    await prisma.chatLog.create({
      data: {
        userMessage: question,
        botResponse: response,
        similarity: best.similarity ?? 0,
      },
    });
    return { source: best.source || "global", response };
  }

  // 4) fallback
  const fallback = "Sorry, I don't know that yet. I'll escalate this to staff.";
  await prisma.chatLog.create({
    data: { userMessage: question, botResponse: fallback, similarity: 0 },
  });
  return { source: "fallback", response: fallback };
}
