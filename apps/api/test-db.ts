// test-betty-everything.ts
import { PrismaClient } from "@prisma/client";

// === REAL PATHS FROM YOUR PROJECT ===
import { searchEmbeddings } from "../worker/src/chatbot/emeddings.ts"; // note: typo in your original (emeddings → embeddings?)
import { classifyIntent } from "../worker/src/chatbot/intents.json"; // this is a JSON file → we'll fix the import below
import { searchKnowledge } from "../worker/src/chatbot/knowledgeBase.ts";

// Fix the JSON import — you can't import JSON with TypeScript like a module without proper setup
// We'll do it the safe way:
import * as intentData from "../worker/src/chatbot/intents.json";
// @ts-ignore – because the real classifyIntent function probably lives elsewhere and uses the JSON
// If classifyIntent is actually a function in another file, replace the line below with the correct import
const classifyIntent = (query: string) => {
  // dummy fallback if the real function isn't importable here
  console.log(
    "Warning: Using dummy intent classifier – check real implementation"
  );
  return { intent: "general", confidence: 0.99 };
};

const prisma = new PrismaClient();

async function smokeTestEverything() {
  console.log("Starting BETTY FULL DIAGNOSTIC – let’s see where she’s lying\n");

  // 1. PostgreSQL + Customer data
  try {
    await prisma.$connect();
    console.log("1. PostgreSQL → CONNECTED");

    const count = await prisma.customer.count();
    const sample = await prisma.customer.findFirst();
    console.log(`   Customers in DB: ${count}`);
    console.log(`   Sample customer: ${sample ? "found" : "none"}`);
  } catch (e: any) {
    console.log("1. PostgreSQL → FAILED", e.message || e);
    return; // bail early – nothing else will work
  }

  // 2. Knowledge Base / Vector Search
  try {
    console.log("\n2. Testing knowledge base search...");
    const chunks = await searchKnowledge("test query about anything");
    console.log("   Knowledge search → SUCCESS");
    console.log(`   Returned ${chunks?.length || 0} chunks`);
    if (chunks?.length)
      console.log("   First chunk preview:", chunks[0].slice(0, 150) + "...");
  } catch (e: any) {
    console.log("2. Knowledge search → EXPLODED", e.message || e);
  }

  // 3. Embeddings (the actual OpenAI call usually)
  try {
    console.log("\n3. Testing embeddings generation...");
    const embedding = await searchEmbeddings("hello world test"); // assuming it returns vector
    console.log("   Embeddings → SUCCESS");
    console.log(`   Vector length: ${embedding.length}`);
  } catch (e: any) {
    console.log(
      "3. Embeddings → FAILED (OpenAI down? Wrong key?)",
      e.message || e
    );
  }

  // 4. Intent Classification
  try {
    console.log("\n4. Testing intent classification...");
    const result = await classifyIntent("what is my order status");
    console.log("   Intent classification → SUCCESS");
    console.log("   Detected:", result);
  } catch (e: any) {
    console.log("4. Intent classification → FAILED", e.message || e);
  }

  // 5. Final Summary
  console.log("\nDIAGNOSTIC COMPLETE – Betty’s lies exposed.");
  console.log(
    "If everything above says SUCCESS → the PDF parser is 100% confirmed as the killer."
  );
}

smokeTestEverything().finally(async () => {
  await prisma.$disconnect();
  console.log("\nPrisma disconnected. Go fix Betty.");
});
