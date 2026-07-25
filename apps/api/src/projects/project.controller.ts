import type { Response } from 'express';
import type { CreateProjectInput, UpdateProjectInput } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as service from './project.service.js';

export async function list(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json({ data: await service.listProjects(tenantId) });
}

export async function get(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json(await service.getProject(tenantId, req.params.id!));
}

export async function create(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  const project = await service.createProject(tenantId, userId, req.body as CreateProjectInput);
  res.status(201).json(project);
}

export async function update(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  const project = await service.updateProject(
    tenantId,
    userId,
    req.params.id!,
    req.body as UpdateProjectInput
  );
  res.json(project);
}

export async function remove(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  await service.deleteProject(tenantId, userId, req.params.id!);
  res.status(204).end();
}
