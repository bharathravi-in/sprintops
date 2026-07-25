import { Router } from 'express';
import { createProjectSchema, updateProjectSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './project.controller.js';

export const projectsRouter = Router();

projectsRouter.use(authenticate);

// View: anyone in the tenant can read projects.
projectsRouter.get('/', authorize('projects', 'view'), asyncHandler(controller.list));
projectsRouter.get('/:id', authorize('projects', 'view'), asyncHandler(controller.get));

// Manage: client_admin / scrum_master / tech_lead.
projectsRouter.post(
  '/',
  authorize('projects', 'manage'),
  validate(createProjectSchema),
  asyncHandler(controller.create)
);
projectsRouter.patch(
  '/:id',
  authorize('projects', 'manage'),
  validate(updateProjectSchema),
  asyncHandler(controller.update)
);
projectsRouter.delete('/:id', authorize('projects', 'manage'), asyncHandler(controller.remove));
