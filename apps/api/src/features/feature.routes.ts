import { Router } from 'express';
import { createFeatureSchema, moveFeatureSchema, updateFeatureSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './feature.controller.js';

export const featuresRouter = Router();

featuresRouter.use(authenticate);

featuresRouter.get('/', authorize('features', 'view'), asyncHandler(controller.list));
featuresRouter.get('/:id', authorize('features', 'view'), asyncHandler(controller.get));

// Create/delete require manage; update/move require "own" (developers may edit
// their assigned features — enforced per-row in the service).
featuresRouter.post(
  '/',
  authorize('features', 'manage'),
  validate(createFeatureSchema),
  asyncHandler(controller.create)
);
featuresRouter.patch(
  '/:id',
  authorize('features', 'own'),
  validate(updateFeatureSchema),
  asyncHandler(controller.update)
);
featuresRouter.patch(
  '/:id/move',
  authorize('features', 'own'),
  validate(moveFeatureSchema),
  asyncHandler(controller.move)
);
featuresRouter.delete('/:id', authorize('features', 'manage'), asyncHandler(controller.remove));
