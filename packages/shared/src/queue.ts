import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null, // avoids BullMQ warning
});

export const jobQueue = new Queue('jobs', { connection });

export type JobTypes =
  | { name: 'parse-pdf'; data: { documentId: string; path: string } }
  | { name: 'chat-request'; data: { customerId: string; message: string } };
