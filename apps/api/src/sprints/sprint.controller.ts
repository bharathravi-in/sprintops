import type { Response } from 'express';
import type { CreateSprintInput, UpdateSprintInput } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as service from './sprint.service.js';

export async function list(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  const projectId = req.query.projectId as string | undefined;
  res.json({ data: await service.listSprints(tenantId, projectId) });
}

export async function get(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json(await service.getSprint(tenantId, req.params.id!));
}

export async function create(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  res.status(201).json(await service.createSprint(tenantId, userId, req.body as CreateSprintInput));
}

export async function update(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  res.json(
    await service.updateSprint(tenantId, userId, req.params.id!, req.body as UpdateSprintInput)
  );
}

export async function remove(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  await service.deleteSprint(tenantId, userId, req.params.id!);
  res.status(204).end();
}
