import { Router } from 'express';
import { createDailyUpdateSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './daily.controller.js';

export const dailyUpdatesRouter = Router();

dailyUpdatesRouter.use(authenticate);

// Any tenant member can log/view their OWN daily updates (the controller scopes
// developers to their own rows and always stamps user_id = caller). Logging
// your own work isn't a privileged action, so no role gate beyond auth.
dailyUpdatesRouter.get('/', asyncHandler(controller.list));
dailyUpdatesRouter.post('/', validate(createDailyUpdateSchema), asyncHandler(controller.create));
