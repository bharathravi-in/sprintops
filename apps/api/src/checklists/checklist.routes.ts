import { Router } from 'express';
import {
  addChecklistItemSchema,
  applyTemplateSchema,
  createTemplateSchema,
  toggleChecklistItemSchema,
} from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './checklist.controller.js';

export const checklistsRouter = Router();

checklistsRouter.use(authenticate);

// Reusable templates — managers curate them.
checklistsRouter.get('/templates', authorize('checklist', 'view'), asyncHandler(controller.listTemplates));
checklistsRouter.post(
  '/templates',
  authorize('checklist', 'manage'),
  validate(createTemplateSchema),
  asyncHandler(controller.createTemplate)
);

// Per-feature checklist — developers may update items on their own features.
checklistsRouter.get(
  '/feature/:featureId',
  authorize('checklist', 'view'),
  asyncHandler(controller.listFeatureChecklist)
);
checklistsRouter.post(
  '/feature/:featureId',
  authorize('checklist', 'own'),
  validate(addChecklistItemSchema),
  asyncHandler(controller.addItem)
);
checklistsRouter.post(
  '/feature/:featureId/apply-template',
  authorize('checklist', 'own'),
  validate(applyTemplateSchema),
  asyncHandler(controller.applyTemplate)
);
checklistsRouter.patch(
  '/item/:itemId',
  authorize('checklist', 'own'),
  validate(toggleChecklistItemSchema),
  asyncHandler(controller.toggleItem)
);
checklistsRouter.delete('/item/:itemId', authorize('checklist', 'manage'), asyncHandler(controller.deleteItem));
