import type {
  CreateFeatureInput,
  Feature,
  MoveFeatureInput,
  Role,
  UpdateFeatureInput,
} from '@sprintops/shared';
import { recordActivity } from '../services/activity.service.js';
import { notify } from '../notifications/notification.service.js';
import { emitToTenant } from '../realtime/socket.js';
import { forbidden, notFound } from '../utils/errors.js';
import * as repo from './feature.repository.js';
import type { FeatureFilter } from './feature.repository.js';

/** Actor context threaded from the request for ownership checks. */
export interface Actor {
  tenantId: string;
  userId: string;
  role: Role;
}

/**
 * Developers have "own" access: they may only mutate features assigned to them.
 * Manager roles (tech_lead/team_lead/scrum_master and above) are unrestricted.
 */
function assertCanMutate(actor: Actor, feature: Feature): void {
  if (actor.role === 'developer' && feature.assignee_id !== actor.userId) {
    throw forbidden('Developers can only update features assigned to them.');
  }
}

export function listFeatures(tenantId: string, filter: FeatureFilter): Promise<Feature[]> {
  return repo.listFeatures(tenantId, filter);
}

export async function getFeature(tenantId: string, id: string): Promise<Feature> {
  const feature = await repo.getFeature(tenantId, id);
  if (!feature) throw notFound('Feature not found');
  return feature;
}

export async function createFeature(actor: Actor, input: CreateFeatureInput): Promise<Feature> {
  const featureKey = await repo.nextFeatureKey(actor.tenantId, input.projectId);
  // Append to the top of its column: use a descending-safe timestamp position.
  const position = Date.now();
  const feature = await repo.insertFeature(
    actor.tenantId,
    actor.userId,
    featureKey,
    position,
    input
  );
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: feature.id,
    action: 'created',
    metadata: { key: featureKey, title: feature.title, projectId: feature.project_id },
  });
  emitToTenant(actor.tenantId, 'feature:changed', { projectId: feature.project_id });
  return feature;
}

export async function updateFeature(
  actor: Actor,
  id: string,
  patch: UpdateFeatureInput
): Promise<Feature> {
  const existing = await repo.getFeature(actor.tenantId, id);
  if (!existing) throw notFound('Feature not found');
  assertCanMutate(actor, existing);

  const updated = await repo.updateFeature(actor.tenantId, id, patch);
  if (!updated) throw notFound('Feature not found');

  // Surface assignment + status changes distinctly on the timeline.
  if (patch.assigneeId && patch.assigneeId !== existing.assignee_id) {
    await recordActivity(actor.tenantId, actor.userId, {
      entityType: 'feature',
      entityId: id,
      action: 'assigned',
      metadata: { assigneeId: patch.assigneeId },
    });
    await notify(actor.tenantId, {
      userId: patch.assigneeId,
      actorId: actor.userId,
      kind: 'assignment',
      title: `You were assigned ${existing.feature_key ?? 'an issue'} · ${existing.title}`,
      entityType: 'feature',
      entityId: id,
    });
  }
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: id,
    action: 'updated',
    metadata: patch as Record<string, unknown>,
  });
  emitToTenant(actor.tenantId, 'feature:changed', { projectId: updated.project_id });
  return updated;
}

/** Board drag-drop: change status + fractional position in one call. */
export async function moveFeature(
  actor: Actor,
  id: string,
  move: MoveFeatureInput
): Promise<Feature> {
  const existing = await repo.getFeature(actor.tenantId, id);
  if (!existing) throw notFound('Feature not found');
  assertCanMutate(actor, existing);

  const updated = await repo.updateFeature(actor.tenantId, id, {
    status: move.status,
    position: move.position,
  });
  if (!updated) throw notFound('Feature not found');

  if (existing.status !== move.status) {
    await recordActivity(actor.tenantId, actor.userId, {
      entityType: 'feature',
      entityId: id,
      action: 'status_changed',
      metadata: { from: existing.status, to: move.status },
    });
  }
  emitToTenant(actor.tenantId, 'feature:changed', { projectId: updated.project_id });
  return updated;
}

export async function deleteFeature(actor: Actor, id: string): Promise<void> {
  const ok = await repo.deleteFeature(actor.tenantId, id);
  if (!ok) throw notFound('Feature not found');
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: id,
    action: 'deleted',
  });
}
