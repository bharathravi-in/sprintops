import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as service from './notification.service.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    res.json({ data: await service.listForUser(tenantId, userId) });
  })
);

notificationsRouter.get(
  '/unread-count',
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    res.json({ count: await service.unreadCount(tenantId, userId) });
  })
);

notificationsRouter.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    await service.markRead(tenantId, userId);
    res.status(204).end();
  })
);

notificationsRouter.post(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    await service.markRead(tenantId, userId, req.params.id!);
    res.status(204).end();
  })
);
