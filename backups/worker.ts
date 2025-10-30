import { Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
});

const jobWorker = new Worker(
  'jobs',
  async (job) => {
    console.log(`Processing job: ${job.name}`, job.data);

    switch (job.name) {
      case 'parse-pdf':
        // TODO: hook into your pdfProcessor.ts logic
        console.log(`Parsing PDF for document: ${job.data.documentId}`);
        break;

      case 'chat-request':
        // TODO: hook into your askBetty() logic
        console.log(`Chat from customer ${job.data.customerId}: ${job.data.message}`);
        break;

      default:
        console.warn(`Unknown job: ${job.name}`);
    }
  },
  { connection }
);

jobWorker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} (${job.name}) completed`);
});

jobWorker.on('failed', (job, err) => {
  console.error(`❌ Job ${job?.id} (${job?.name}) failed:`, err);
});

const pdfQueue = new Queue('pdf:ingest', { connection });

new Worker('pdf:ingest', async job => {
  console.log('Processing pdf job', job.id, job.data);
  // TODO: implement PDF ingest, chunking, embeddings
}, { connection });

console.log('Worker started');


const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379');
