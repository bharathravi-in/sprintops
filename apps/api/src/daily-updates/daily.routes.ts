import { Router } from 'express';
import { createDailyUpdateSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './daily.controller.js';

export const dailyUpdatesRouter = Router();

dailyUpdatesRouter.use(authenticate);

// Everyone in the tenant can view (developers are scoped to their own in the
// controller); developers own the create action (log their own updates).
dailyUpdatesRouter.get('/', authorize('daily_tracker', 'view'), asyncHandler(controller.list));
dailyUpdatesRouter.post(
  '/',
  authorize('daily_tracker', 'own'),
  validate(createDailyUpdateSchema),
  asyncHandler(controller.create)
);
