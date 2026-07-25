import type { Response } from 'express';
import type { CreateDailyUpdateInput } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import { recordActivity } from '../services/activity.service.js';
import * as repo from './daily.repository.js';

export async function list(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId, role } = getContext(req);
  // Developers only ever see their own daily updates.
  const userFilter = role === 'developer' ? userId : (req.query.userId as string | undefined);
  const data = await repo.listDailyUpdates(tenantId, {
    userId: userFilter,
    featureId: req.query.featureId as string | undefined,
  });
  res.json({ data });
}

export async function create(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  const update = await repo.insertDailyUpdate(tenantId, userId, req.body as CreateDailyUpdateInput);
  if (update.feature_id) {
    await recordActivity(tenantId, userId, {
      entityType: 'feature',
      entityId: update.feature_id,
      action: 'daily_update_added',
      metadata: { hours: update.hours_worked },
    });
  }
  res.status(201).json(update);
}
