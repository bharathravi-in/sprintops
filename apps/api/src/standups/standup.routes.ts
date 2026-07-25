import { Router } from 'express';
import { createStandupSchema, upsertStandupEntrySchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './standup.controller.js';

export const standupsRouter = Router();

standupsRouter.use(authenticate);

// View: any tenant member. Starting a standup is a lead/scrum-master action
// (governed by the "projects" module). Posting your own entry needs only auth.
standupsRouter.get('/', asyncHandler(controller.list));
standupsRouter.get('/:id', asyncHandler(controller.get));
standupsRouter.post(
  '/',
  authorize('projects', 'manage'),
  validate(createStandupSchema),
  asyncHandler(controller.create)
);
standupsRouter.post(
  '/:id/entries',
  validate(upsertStandupEntrySchema),
  asyncHandler(controller.upsertEntry)
);
