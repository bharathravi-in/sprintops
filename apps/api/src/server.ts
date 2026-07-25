import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { startEmailWorker } from './jobs/email.worker.js';
import { initRealtime } from './realtime/socket.js';
import { logger } from './utils/logger.js';

const app = createApp();
const server = createServer(app);

// Realtime fan-out (Socket.io) shares the HTTP server.
initRealtime(server);

// Background email worker (no-ops gracefully if Redis is unavailable).
startEmailWorker();

server.listen(env.API_PORT, () => {
  logger.info(`SprintOps API listening on ${env.API_BASE_URL} (${env.NODE_ENV})`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
