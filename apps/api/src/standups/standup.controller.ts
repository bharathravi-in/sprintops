import type { Response } from 'express';
import type { CreateStandupInput, UpsertStandupEntryInput } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as service from './standup.service.js';

export async function list(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json({ data: await service.listStandups(tenantId, req.query.projectId as string | undefined) });
}

export async function get(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json(await service.getStandup(tenantId, req.params.id!));
}

export async function create(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  const standup = await service.createOrGetStandup(tenantId, userId, req.body as CreateStandupInput);
  res.status(201).json(standup);
}

export async function upsertEntry(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  const detail = await service.upsertMyEntry(
    tenantId,
    userId,
    req.params.id!,
    req.body as UpsertStandupEntryInput
  );
  res.json(detail);
}
