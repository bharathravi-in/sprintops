import type {
  ChecklistTemplate,
  CreateTemplateInput,
  FeatureChecklistItem,
  Role,
} from '@sprintops/shared';
import { getFeature } from '../features/feature.repository.js';
import { recordActivity } from '../services/activity.service.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import * as repo from './checklist.repository.js';

interface Actor {
  tenantId: string;
  userId: string;
  role: Role;
}

/** Developers may only edit checklists on features assigned to them. */
async function assertFeatureAccess(actor: Actor, featureId: string): Promise<void> {
  if (actor.role !== 'developer') return;
  const feature = await getFeature(actor.tenantId, featureId);
  if (!feature) throw notFound('Feature not found');
  if (feature.assignee_id !== actor.userId) {
    throw forbidden('Developers can only update checklists on features assigned to them.');
  }
}

// ── Templates ───────────────────────────────────────────────────────────────
export function listTemplates(tenantId: string): Promise<ChecklistTemplate[]> {
  return repo.listTemplates(tenantId);
}

export function createTemplate(
  tenantId: string,
  userId: string,
  input: CreateTemplateInput
): Promise<ChecklistTemplate> {
  return repo.insertTemplate(tenantId, userId, input);
}

// ── Per-feature checklist ────────────────────────────────────────────────────
export function listFeatureChecklist(
  tenantId: string,
  featureId: string
): Promise<FeatureChecklistItem[]> {
  return repo.listFeatureChecklist(tenantId, featureId);
}

export async function addItem(
  actor: Actor,
  featureId: string,
  label: string
): Promise<FeatureChecklistItem> {
  await assertFeatureAccess(actor, featureId);
  const position = await repo.nextChecklistPosition(actor.tenantId, featureId);
  const item = await repo.addChecklistItem(actor.tenantId, featureId, label, position);
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: featureId,
    action: 'checklist_item_added',
    metadata: { label },
  });
  return item;
}

export async function applyTemplate(
  actor: Actor,
  featureId: string,
  templateId: string
): Promise<FeatureChecklistItem[]> {
  await assertFeatureAccess(actor, featureId);
  const items = await repo.templateItems(actor.tenantId, templateId);
  if (items.length === 0) throw badRequest('Template has no items');
  const start = await repo.nextChecklistPosition(actor.tenantId, featureId);
  const created = await repo.addChecklistItems(
    actor.tenantId,
    featureId,
    items.map((i) => i.label),
    start
  );
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: featureId,
    action: 'checklist_template_applied',
    metadata: { templateId, count: created.length },
  });
  return created;
}

export async function toggleItem(
  actor: Actor,
  itemId: string,
  isDone: boolean
): Promise<FeatureChecklistItem> {
  const existing = await repo.getChecklistItem(actor.tenantId, itemId);
  if (!existing) throw notFound('Checklist item not found');
  await assertFeatureAccess(actor, existing.feature_id);

  const updated = await repo.toggleChecklistItem(actor.tenantId, itemId, isDone, actor.userId);
  if (!updated) throw notFound('Checklist item not found');
  await recordActivity(actor.tenantId, actor.userId, {
    entityType: 'feature',
    entityId: existing.feature_id,
    action: 'checklist_updated',
    metadata: { label: existing.label, isDone },
  });
  return updated;
}

export async function deleteItem(actor: Actor, itemId: string): Promise<void> {
  const existing = await repo.getChecklistItem(actor.tenantId, itemId);
  if (!existing) throw notFound('Checklist item not found');
  const ok = await repo.deleteChecklistItem(actor.tenantId, itemId);
  if (!ok) throw notFound('Checklist item not found');
}
