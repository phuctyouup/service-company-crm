import { Queue, QueueOptions } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
});

connection.on('error', (err) => {
  console.error('Redis connection error:', err);
});

const defaultJobOptions: QueueOptions['defaultJobOptions'] = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000,
  },
  removeOnComplete: {
    count: 100, // keep last 100 completed jobs
  },
  removeOnFail: {
    count: 500, // keep last 500 failed jobs
  },
};

export const jobQueue = new Queue('jobs', { 
  connection,
  defaultJobOptions,
});

export type JobTypes =
  | { name: 'parse-pdf'; data: { documentId: string; path: string } }
  | { name: 'chat-request'; data: { customerId: string; message: string } };

// Export connection for worker processes
export { connection };
