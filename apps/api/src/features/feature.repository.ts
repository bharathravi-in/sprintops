import type {
  CreateFeatureInput,
  Feature,
  FeatureStatus,
  UpdateFeatureInput,
} from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

/** Features data access — every query is tenant-scoped (service-role bypasses RLS). */
const TABLE = 'features';

export interface FeatureFilter {
  projectId?: string;
  sprintId?: string;
  status?: FeatureStatus;
  assigneeId?: string;
}

export async function listFeatures(tenantId: string, filter: FeatureFilter): Promise<Feature[]> {
  let q = supabaseAdmin.from(TABLE).select('*').eq('tenant_id', tenantId);
  if (filter.projectId) q = q.eq('project_id', filter.projectId);
  if (filter.sprintId) q = q.eq('sprint_id', filter.sprintId);
  if (filter.status) q = q.eq('status', filter.status);
  if (filter.assigneeId) q = q.eq('assignee_id', filter.assigneeId);
  const { data, error } = await q.order('position', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Feature[];
}

export async function getFeature(tenantId: string, id: string): Promise<Feature | null> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Feature) ?? null;
}

/** Next feature key like "WEB-14", derived from the project key + count. */
export async function nextFeatureKey(tenantId: string, projectId: string): Promise<string> {
  const [{ data: project }, { count }] = await Promise.all([
    supabaseAdmin.from('projects').select('key').eq('tenant_id', tenantId).eq('id', projectId).single(),
    supabaseAdmin
      .from(TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('project_id', projectId),
  ]);
  const prefix = (project?.key as string) ?? 'FEAT';
  return `${prefix}-${(count ?? 0) + 1}`;
}

export async function insertFeature(
  tenantId: string,
  createdBy: string,
  featureKey: string,
  position: number,
  input: CreateFeatureInput
): Promise<Feature> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({
      tenant_id: tenantId,
      created_by: createdBy,
      feature_key: featureKey,
      position,
      project_id: input.projectId,
      sprint_id: input.sprintId ?? null,
      parent_id: input.parentId ?? null,
      type: input.type ?? 'task',
      title: input.title,
      description: input.description ?? null,
      acceptance_criteria: input.acceptanceCriteria ?? null,
      status: input.status ?? 'backlog',
      priority: input.priority ?? 'medium',
      complexity: input.complexity ?? null,
      story_points: input.storyPoints ?? null,
      estimated_hours: input.estimatedHours ?? null,
      module: input.module ?? null,
      assignee_id: input.assigneeId ?? null,
      reviewer_id: input.reviewerId ?? null,
      start_date: input.startDate ?? null,
      due_date: input.dueDate ?? null,
      repository: input.repository ?? null,
      branch: input.branch ?? null,
      pr_link: input.prLink ?? null,
      build_url: input.buildUrl ?? null,
      deployment_url: input.deploymentUrl ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Feature;
}

const FIELD_MAP: Record<string, string> = {
  type: 'type',
  parentId: 'parent_id',
  title: 'title',
  description: 'description',
  acceptanceCriteria: 'acceptance_criteria',
  status: 'status',
  priority: 'priority',
  complexity: 'complexity',
  storyPoints: 'story_points',
  estimatedHours: 'estimated_hours',
  module: 'module',
  assigneeId: 'assignee_id',
  reviewerId: 'reviewer_id',
  sprintId: 'sprint_id',
  startDate: 'start_date',
  dueDate: 'due_date',
  repository: 'repository',
  branch: 'branch',
  prLink: 'pr_link',
  buildUrl: 'build_url',
  deploymentUrl: 'deployment_url',
};

export async function updateFeature(
  tenantId: string,
  id: string,
  patch: UpdateFeatureInput & { position?: number }
): Promise<Feature | null> {
  const mapped: Record<string, unknown> = {};
  for (const [key, col] of Object.entries(FIELD_MAP)) {
    if ((patch as Record<string, unknown>)[key] !== undefined) {
      mapped[col] = (patch as Record<string, unknown>)[key];
    }
  }
  if (patch.position !== undefined) mapped.position = patch.position;

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(mapped)
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as Feature) ?? null;
}

export async function deleteFeature(tenantId: string, id: string): Promise<boolean> {
  const { error, count } = await supabaseAdmin
    .from(TABLE)
    .delete({ count: 'exact' })
    .eq('tenant_id', tenantId)
    .eq('id', id);
  if (error) throw error;
  return (count ?? 0) > 0;
}
