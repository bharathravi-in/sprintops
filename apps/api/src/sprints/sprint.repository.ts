import type { CreateSprintInput, Sprint, UpdateSprintInput } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

/** Sprints data access — every query is tenant-scoped (service-role bypasses RLS). */
const TABLE = 'sprints';

export async function listSprints(tenantId: string, projectId?: string): Promise<Sprint[]> {
  let q = supabaseAdmin.from(TABLE).select('*').eq('tenant_id', tenantId);
  if (projectId) q = q.eq('project_id', projectId);
  const { data, error } = await q.order('start_date', { ascending: false, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as Sprint[];
}

export async function getSprint(tenantId: string, id: string): Promise<Sprint | null> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Sprint) ?? null;
}

export async function insertSprint(tenantId: string, input: CreateSprintInput): Promise<Sprint> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({
      tenant_id: tenantId,
      project_id: input.projectId,
      name: input.name,
      goal: input.goal ?? null,
      start_date: input.startDate ?? null,
      end_date: input.endDate ?? null,
      capacity_points: input.capacityPoints ?? null,
      status: input.status ?? 'planned',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Sprint;
}

export async function updateSprint(
  tenantId: string,
  id: string,
  patch: UpdateSprintInput
): Promise<Sprint | null> {
  const mapped: Record<string, unknown> = {};
  if (patch.name !== undefined) mapped.name = patch.name;
  if (patch.goal !== undefined) mapped.goal = patch.goal;
  if (patch.startDate !== undefined) mapped.start_date = patch.startDate;
  if (patch.endDate !== undefined) mapped.end_date = patch.endDate;
  if (patch.capacityPoints !== undefined) mapped.capacity_points = patch.capacityPoints;
  if (patch.status !== undefined) mapped.status = patch.status;

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(mapped)
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as Sprint) ?? null;
}

export async function deleteSprint(tenantId: string, id: string): Promise<boolean> {
  const { error, count } = await supabaseAdmin
    .from(TABLE)
    .delete({ count: 'exact' })
    .eq('tenant_id', tenantId)
    .eq('id', id);
  if (error) throw error;
  return (count ?? 0) > 0;
}
