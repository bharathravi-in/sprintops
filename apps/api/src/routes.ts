import { Router } from 'express';
import { activitiesRouter } from './activities/activity.routes.js';
import { attachmentsRouter } from './attachments/attachment.routes.js';
import { authRouter } from './auth/auth.routes.js';
import { checklistsRouter } from './checklists/checklist.routes.js';
import { commentsRouter } from './comments/comment.routes.js';
import { meetingsRouter } from './meetings/meeting.routes.js';
import { notificationsRouter } from './notifications/notification.routes.js';
import { searchRouter } from './search/search.routes.js';
import { dailyUpdatesRouter } from './daily-updates/daily.routes.js';
import { dashboardRouter } from './dashboard/dashboard.routes.js';
import { featuresRouter } from './features/feature.routes.js';
import { projectsRouter } from './projects/project.routes.js';
import { sprintsRouter } from './sprints/sprint.routes.js';
import { standupsRouter } from './standups/standup.routes.js';
import { usersRouter } from './users/user.routes.js';

/**
 * Top-level API router. Modules are mounted here as phases land.
 * Phase 1 will add: projects, sprints, features, checklists, daily-updates.
 */
export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'sprintops-api' });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/projects', projectsRouter);
apiRouter.use('/sprints', sprintsRouter);
apiRouter.use('/standups', standupsRouter);
apiRouter.use('/features', featuresRouter);
apiRouter.use('/checklists', checklistsRouter);
apiRouter.use('/daily-updates', dailyUpdatesRouter);
apiRouter.use('/comments', commentsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/activities', activitiesRouter);
apiRouter.use('/attachments', attachmentsRouter);
apiRouter.use('/meetings', meetingsRouter);
apiRouter.use('/search', searchRouter);
