import type { Response } from 'express';
import type {
  CreateFeatureInput,
  FeatureStatus,
  MoveFeatureInput,
  UpdateFeatureInput,
} from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as service from './feature.service.js';
import type { Actor } from './feature.service.js';

function actorOf(req: AuthedRequest): Actor {
  const { tenantId, userId, role } = getContext(req);
  return { tenantId, userId, role };
}

export async function list(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json({
    data: await service.listFeatures(tenantId, {
      projectId: req.query.projectId as string | undefined,
      sprintId: req.query.sprintId as string | undefined,
      status: req.query.status as FeatureStatus | undefined,
      assigneeId: req.query.assigneeId as string | undefined,
    }),
  });
}

export async function get(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json(await service.getFeature(tenantId, req.params.id!));
}

export async function create(req: AuthedRequest, res: Response): Promise<void> {
  res.status(201).json(await service.createFeature(actorOf(req), req.body as CreateFeatureInput));
}

export async function update(req: AuthedRequest, res: Response): Promise<void> {
  res.json(await service.updateFeature(actorOf(req), req.params.id!, req.body as UpdateFeatureInput));
}

export async function move(req: AuthedRequest, res: Response): Promise<void> {
  res.json(await service.moveFeature(actorOf(req), req.params.id!, req.body as MoveFeatureInput));
}

export async function remove(req: AuthedRequest, res: Response): Promise<void> {
  await service.deleteFeature(actorOf(req), req.params.id!);
  res.status(204).end();
}
