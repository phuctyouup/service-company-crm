import { Worker, Queue } from "bullmq";
import IORedis from "ioredis";
import { askBetty } from "./chatbot/index";
import { processPDF } from "./chatbot/pdfProcessor";
import { storeChunk } from "./chatbot/knowledgeBase";
import { prisma } from "./chatbot/prisma";
import { ensureBucketsExist } from "../../../packages/shared/src/minio";

(async () => {
  await ensureBucketsExist();
  console.log("✅ MinIO buckets initialized");

  // Single Redis connection
  const connection = new IORedis({
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest: null,
  });

  // Main worker
  const jobWorker = new Worker(
    "jobs",
    async (job) => {
      console.log(`🔄 Processing job: ${job.name}`, job.data);
      switch (job.name) {
        case "parsePdf": {
          const { documentId, path: filePath, customerId } = job.data;
          const doc = await prisma.document.findUnique({
            where: { id: documentId },
          });
          if (!doc) throw new Error(`Document ${documentId} not found`);
          const chunks = await processPDF(filePath);
          for (const chunk of chunks)
            await storeChunk(doc.title, chunk.content, customerId);
          console.log(`✅ Processed ${chunks.length} chunks`);
          break;
        }

        case "chat-request": {
          const { customerId, message } = job.data;
          const result = await askBetty(message, customerId);
          console.log(`🤖 Betty responded:`, result.response.substring(0, 100));
          return result;
        }

        default:
          console.warn(`⚠️ Unknown job type: ${job.name}`);
      }
    },
    { connection }
  );

  const pdfWorker = new Worker(
    "pdf:ingest",
    async (job) => {
      const { documentId, path: filePath, customerId } = job.data;
      const chunks = await processPDF(filePath);
      for (const chunk of chunks)
        await storeChunk(
          job.data.filename || "unknown",
          chunk.content,
          customerId
        );
      console.log(`✅ Ingested ${chunks.length} chunks`);
    },
    { connection }
  );

  jobWorker.on("completed", (job) =>
    console.log(`✅ Job ${job.id} (${job.name}) completed`)
  );
  jobWorker.on("failed", (job, err) =>
    console.error(`❌ Job ${job?.id} (${job?.name}) failed:`, err.message)
  );
  pdfWorker.on("completed", (job) =>
    console.log(`✅ PDF job ${job.id} completed`)
  );
  pdfWorker.on("failed", (job, err) =>
    console.error(`❌ PDF job ${job?.id} failed:`, err.message)
  );

  process.on("SIGTERM", async () => {
    console.log("🛑 SIGTERM received, closing workers...");
    await jobWorker.close();
    await pdfWorker.close();
    await connection.quit();
    process.exit(0);
  });

  console.log("🚀 Worker started and listening for jobs...");
  console.log("📋 Registered job types: parse-pdf, chat-request");
  console.log("📋 Registered queues: jobs, pdf:ingest");
})();
