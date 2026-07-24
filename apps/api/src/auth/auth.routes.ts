import { Router } from 'express';
import { inviteUserSchema, loginSchema, refreshSchema, registerSchema } from '@sprintops/shared';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as controller from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema), asyncHandler(controller.register));
authRouter.post('/login', validate(loginSchema), asyncHandler(controller.login));
authRouter.post('/refresh', validate(refreshSchema), asyncHandler(controller.refresh));

authRouter.get('/me', authenticate, asyncHandler(controller.me));

authRouter.post(
  '/invitations',
  authenticate,
  authorize('users', 'limited'),
  validate(inviteUserSchema),
  asyncHandler(controller.inviteUser)
);
