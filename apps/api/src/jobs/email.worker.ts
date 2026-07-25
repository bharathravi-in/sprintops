import { Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { EMAIL_QUEUE, getConnection, type EmailJob } from './queue.js';

/**
 * Processes queued emails. When SMTP isn't configured (local dev) the message
 * is logged instead of sent, so the pipeline is observable end-to-end without
 * a mail server. Wire nodemailer here once SMTP_* env vars are set.
 */
export function startEmailWorker(): Worker<EmailJob> | null {
  const connection = getConnection();
  if (!connection) return null;

  const smtpConfigured = !!process.env.SMTP_HOST;

  const worker = new Worker<EmailJob>(
    EMAIL_QUEUE,
    async (job) => {
      const { to, subject, text } = job.data;
      if (!smtpConfigured) {
        logger.info({ to, subject, from: env.MAIL_FROM }, `[email:dev] ${text.slice(0, 160)}`);
        return;
      }
      // SMTP path (configure SMTP_HOST/PORT/USER/PASS to enable).
      const nodemailer = await import('nodemailer').catch(() => null);
      if (!nodemailer) {
        logger.warn('nodemailer not installed — skipping send');
        return;
      }
      const transport = nodemailer.default.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
      await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
    },
    { connection, concurrency: 5 }
  );

  worker.on('failed', (job, err) => logger.warn({ jobId: job?.id, err }, 'Email job failed'));
  logger.info(smtpConfigured ? 'Email worker ready (SMTP)' : 'Email worker ready (dev log mode)');
  return worker;
}
