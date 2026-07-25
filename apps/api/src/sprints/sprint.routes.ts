import { Router } from 'express';
import { createSprintSchema, updateSprintSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './sprint.controller.js';

export const sprintsRouter = Router();

sprintsRouter.use(authenticate);

// Sprints are governed by the "projects" module in the permission matrix
// (scrum masters & tech leads manage; everyone in the tenant can view).
sprintsRouter.get('/', authorize('projects', 'view'), asyncHandler(controller.list));
sprintsRouter.get('/:id', authorize('projects', 'view'), asyncHandler(controller.get));
sprintsRouter.post(
  '/',
  authorize('projects', 'manage'),
  validate(createSprintSchema),
  asyncHandler(controller.create)
);
sprintsRouter.patch(
  '/:id',
  authorize('projects', 'manage'),
  validate(updateSprintSchema),
  asyncHandler(controller.update)
);
sprintsRouter.delete('/:id', authorize('projects', 'manage'), asyncHandler(controller.remove));
