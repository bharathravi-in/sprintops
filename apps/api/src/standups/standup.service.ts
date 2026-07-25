import type {
  CreateStandupInput,
  Standup,
  StandupDetail,
  UpsertStandupEntryInput,
} from '@sprintops/shared';
import { recordActivity } from '../services/activity.service.js';
import { badRequest, notFound } from '../utils/errors.js';
import * as repo from './standup.repository.js';

const today = () => new Date().toISOString().slice(0, 10);

export function listStandups(tenantId: string, projectId?: string) {
  return repo.listStandups(tenantId, projectId);
}

export async function getStandup(tenantId: string, id: string): Promise<StandupDetail> {
  const standup = await repo.getStandupWithEntries(tenantId, id);
  if (!standup) throw notFound('Standup not found');
  return standup;
}

/** Start today's standup for a sprint, or return the existing one (idempotent). */
export async function createOrGetStandup(
  tenantId: string,
  userId: string,
  input: CreateStandupInput
): Promise<Standup> {
  const date = input.date ?? today();
  const ctx = await repo.sprintContext(tenantId, input.sprintId);
  if (!ctx) throw badRequest('Sprint not found');

  const existing = await repo.findStandup(tenantId, input.sprintId, date);
  if (existing) return existing;

  const reference = `SU-${ctx.projectKey}-${date.replace(/-/g, '')}`;
  const standup = await repo.insertStandup(tenantId, {
    projectId: ctx.projectId,
    sprintId: input.sprintId,
    date,
    reference,
    facilitatorId: userId,
  });
  await recordActivity(tenantId, userId, {
    entityType: 'standup',
    entityId: standup.id,
    action: 'created',
    metadata: { reference, sprint: ctx.sprintName },
  });
  return standup;
}

export async function upsertMyEntry(
  tenantId: string,
  userId: string,
  standupId: string,
  input: UpsertStandupEntryInput
): Promise<StandupDetail> {
  const standup = await repo.getStandupWithEntries(tenantId, standupId);
  if (!standup) throw notFound('Standup not found');

  await repo.upsertEntry(tenantId, standupId, userId, input);

  // Surface blockers on the activity feed so leads see them on the dashboard.
  if (input.blockers?.trim()) {
    await recordActivity(tenantId, userId, {
      entityType: 'standup',
      entityId: standupId,
      action: 'standup_blocker',
      metadata: { reference: standup.reference, blockers: input.blockers },
    });
  }
  return getStandup(tenantId, standupId);
}
