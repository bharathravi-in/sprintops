import type { CreateSprintInput, Sprint, UpdateSprintInput } from '@sprintops/shared';
import { recordActivity } from '../services/activity.service.js';
import { notFound } from '../utils/errors.js';
import * as repo from './sprint.repository.js';

export function listSprints(tenantId: string, projectId?: string): Promise<Sprint[]> {
  return repo.listSprints(tenantId, projectId);
}

export async function getSprint(tenantId: string, id: string): Promise<Sprint> {
  const sprint = await repo.getSprint(tenantId, id);
  if (!sprint) throw notFound('Sprint not found');
  return sprint;
}

export async function createSprint(
  tenantId: string,
  userId: string,
  input: CreateSprintInput
): Promise<Sprint> {
  const sprint = await repo.insertSprint(tenantId, input);
  await recordActivity(tenantId, userId, {
    entityType: 'sprint',
    entityId: sprint.id,
    action: 'created',
    metadata: { name: sprint.name, projectId: sprint.project_id },
  });
  return sprint;
}

export async function updateSprint(
  tenantId: string,
  userId: string,
  id: string,
  patch: UpdateSprintInput
): Promise<Sprint> {
  const updated = await repo.updateSprint(tenantId, id, patch);
  if (!updated) throw notFound('Sprint not found');
  await recordActivity(tenantId, userId, {
    entityType: 'sprint',
    entityId: id,
    action: 'updated',
    metadata: patch as Record<string, unknown>,
  });
  return updated;
}

export async function deleteSprint(
  tenantId: string,
  userId: string,
  id: string
): Promise<void> {
  const ok = await repo.deleteSprint(tenantId, id);
  if (!ok) throw notFound('Sprint not found');
  await recordActivity(tenantId, userId, { entityType: 'sprint', entityId: id, action: 'deleted' });
}
