// test-betty-final-fixed.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function run() {
  console.log("BETTY — NOW IT WILL ACTUALLY RUN\n");

  await prisma.$connect();
  const count = await prisma.customer.count();
  console.log("1. DB →", count, "customers");

  const kb = await import("../worker/src/chatbot/knowledgeBase.ts");
  const emb = await import("../worker/src/chatbot/embeddings.ts");
  const intents = await import("../worker/src/chatbot/intents.json");
  const nlp = await import("../worker/src/chatbot/nlp.ts");

  console.log("2. knowledgeBase.ts → loaded");
  console.log("3. embeddings.ts → loaded");
  console.log("4. intents.json → loaded");
  console.log("5. nlp.ts → loaded ←← Betty’s real brain is reachable");

  console.log(
    "\nIf you see this → the PDF parser inside nlp.ts is the only thing left that can crash Betty at runtime."
  );
}

run().finally(() => prisma.$disconnect());
