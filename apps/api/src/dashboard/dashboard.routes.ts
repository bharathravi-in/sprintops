import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { asyncHandler } from '../utils/async-handler.js';
import { getSummary } from './dashboard.service.js';

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);

/** Live delivery KPIs + recent activity for the current tenant. */
dashboardRouter.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    res.json(await getSummary(tenantId));
  })
);
