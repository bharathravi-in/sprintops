import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { buildOpenApiDocument } from './docs/openapi.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { apiRouter } from './routes.js';
import { logger } from './utils/logger.js';

/** Builds the configured Express app (used by the server and by tests). */
export function createApp(): Express {
  const app = express();

  // Swagger UI loads inline assets; relax the default helmet CSP for those routes.
  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  // ── API docs (OpenAPI generated from shared Zod schemas) ──────────────
  const openApiDoc = buildOpenApiDocument();
  app.get('/api/docs.json', (_req, res) => res.json(openApiDoc));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc, { customSiteTitle: 'SprintOps API' }));
  app.get('/', (_req, res) => res.redirect('/api/docs'));

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
