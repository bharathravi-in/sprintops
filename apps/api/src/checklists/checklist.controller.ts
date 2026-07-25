import type { Response } from 'express';
import type { CreateTemplateInput, Role } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as service from './checklist.service.js';

function actorOf(req: AuthedRequest): { tenantId: string; userId: string; role: Role } {
  const { tenantId, userId, role } = getContext(req);
  return { tenantId, userId, role };
}

export async function listTemplates(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json({ data: await service.listTemplates(tenantId) });
}

export async function createTemplate(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId, userId } = getContext(req);
  res.status(201).json(await service.createTemplate(tenantId, userId, req.body as CreateTemplateInput));
}

export async function listFeatureChecklist(req: AuthedRequest, res: Response): Promise<void> {
  const { tenantId } = getContext(req);
  res.json({ data: await service.listFeatureChecklist(tenantId, req.params.featureId!) });
}

export async function addItem(req: AuthedRequest, res: Response): Promise<void> {
  const item = await service.addItem(actorOf(req), req.params.featureId!, (req.body as { label: string }).label);
  res.status(201).json(item);
}

export async function applyTemplate(req: AuthedRequest, res: Response): Promise<void> {
  const items = await service.applyTemplate(
    actorOf(req),
    req.params.featureId!,
    (req.body as { templateId: string }).templateId
  );
  res.status(201).json({ data: items });
}

export async function toggleItem(req: AuthedRequest, res: Response): Promise<void> {
  const item = await service.toggleItem(actorOf(req), req.params.itemId!, (req.body as { isDone: boolean }).isDone);
  res.json(item);
}

export async function deleteItem(req: AuthedRequest, res: Response): Promise<void> {
  await service.deleteItem(actorOf(req), req.params.itemId!);
  res.status(204).end();
}
