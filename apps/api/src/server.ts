import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(env.API_PORT, () => {
  logger.info(`SprintOps API listening on ${env.API_BASE_URL} (${env.NODE_ENV})`);
});

// Socket.io realtime is wired here in Phase 2.

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
