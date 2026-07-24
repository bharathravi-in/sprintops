import { Router } from 'express';
import { authRouter } from './auth/auth.routes.js';

/**
 * Top-level API router. Modules are mounted here as phases land.
 * Phase 1 will add: projects, sprints, features, checklists, daily-updates.
 */
export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'sprintops-api' });
});

apiRouter.use('/auth', authRouter);

// Phase 1 mounts (stubbed until implemented):
// apiRouter.use('/projects', projectsRouter);
// apiRouter.use('/sprints', sprintsRouter);
// apiRouter.use('/features', featuresRouter);
// apiRouter.use('/checklists', checklistsRouter);
// apiRouter.use('/daily-updates', dailyUpdatesRouter);
