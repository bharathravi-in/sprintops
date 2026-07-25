import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export const EMAIL_QUEUE = 'email';

export interface EmailJob {
  to: string;
  subject: string;
  text: string;
}

/**
 * Shared Redis connection for BullMQ. `maxRetriesPerRequest: null` is required
 * by BullMQ workers. If Redis is unavailable we log once and degrade to no-op
 * enqueues rather than failing the request that triggered the job.
 */
let connection: Redis | null = null;
let emailQueue: Queue<EmailJob> | null = null;
let redisDown = false;

export function getConnection(): Redis | null {
  if (redisDown) return null;
  if (!connection) {
    connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null, lazyConnect: false });
    connection.on('error', (err: Error) => {
      if (!redisDown) {
        redisDown = true;
        logger.warn({ err: err.message }, 'Redis unavailable — background jobs disabled');
      }
    });
  }
  return connection;
}

export function getEmailQueue(): Queue<EmailJob> | null {
  const conn = getConnection();
  if (!conn) return null;
  emailQueue ??= new Queue<EmailJob>(EMAIL_QUEUE, { connection: conn });
  return emailQueue;
}

/** Enqueue an email. Best-effort: never throws into the request path. */
export async function enqueueEmail(job: EmailJob): Promise<void> {
  try {
    const q = getEmailQueue();
    if (!q) return;
    await q.add('send', job, {
      removeOnComplete: 100,
      removeOnFail: 200,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });
  } catch (err) {
    logger.warn({ err }, 'Failed to enqueue email');
  }
}
