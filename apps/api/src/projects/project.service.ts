import {
  PLAN_FEATURES,
  type CreateProjectInput,
  type PlanTier,
  type Project,
  type UpdateProjectInput,
} from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { recordActivity } from '../services/activity.service.js';
import { conflict, notFound, planLimit } from '../utils/errors.js';
import * as repo from './project.repository.js';

async function tenantPlan(tenantId: string): Promise<PlanTier> {
  const { data } = await supabaseAdmin
    .from('tenants')
    .select('plan')
    .eq('id', tenantId)
    .single();
  return (data?.plan as PlanTier) ?? 'starter';
}

export function listProjects(tenantId: string): Promise<Project[]> {
  return repo.listProjects(tenantId);
}

export async function getProject(tenantId: string, id: string): Promise<Project> {
  const project = await repo.getProject(tenantId, id);
  if (!project) throw notFound('Project not found');
  return project;
}

export async function createProject(
  tenantId: string,
  userId: string,
  input: CreateProjectInput
): Promise<Project> {
  // Plan gate: enforce the project cap for the tenant's tier.
  const plan = await tenantPlan(tenantId);
  const max = PLAN_FEATURES[plan].maxProjects;
  if (max !== null) {
    const current = await repo.countProjects(tenantId);
    if (current >= max) {
      throw planLimit(
        `Your ${plan} plan allows up to ${max} projects. Upgrade to add more.`
      );
    }
  }

  if (await repo.keyExists(tenantId, input.key)) {
    throw conflict(`Project key "${input.key}" is already in use.`);
  }

  const project = await repo.insertProject(tenantId, userId, input);
  await recordActivity(tenantId, userId, {
    entityType: 'project',
    entityId: project.id,
    action: 'created',
    metadata: { name: project.name, key: project.key },
  });
  return project;
}

export async function updateProject(
  tenantId: string,
  userId: string,
  id: string,
  patch: UpdateProjectInput
): Promise<Project> {
  const updated = await repo.updateProject(tenantId, id, patch);
  if (!updated) throw notFound('Project not found');
  await recordActivity(tenantId, userId, {
    entityType: 'project',
    entityId: id,
    action: 'updated',
    metadata: patch as Record<string, unknown>,
  });
  return updated;
}

export async function deleteProject(
  tenantId: string,
  userId: string,
  id: string
): Promise<void> {
  const ok = await repo.deleteProject(tenantId, id);
  if (!ok) throw notFound('Project not found');
  await recordActivity(tenantId, userId, {
    entityType: 'project',
    entityId: id,
    action: 'deleted',
  });
}
