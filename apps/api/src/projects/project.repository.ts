import type { CreateProjectInput, Project, UpdateProjectInput } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

/**
 * Projects data access. Uses the service-role client (bypasses RLS) so EVERY
 * query MUST filter by tenant_id — that filter is the tenant boundary here,
 * with Postgres RLS as defense-in-depth for any other access path.
 */
const TABLE = 'projects';

export async function listProjects(tenantId: string): Promise<Project[]> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Project[];
}

export async function getProject(tenantId: string, id: string): Promise<Project | null> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Project) ?? null;
}

export async function countProjects(tenantId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from(TABLE)
    .select('id', { count: 'exact', head: true })
    .eq('tenant_id', tenantId);
  if (error) throw error;
  return count ?? 0;
}

export async function keyExists(tenantId: string, key: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('id')
    .eq('tenant_id', tenantId)
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function insertProject(
  tenantId: string,
  createdBy: string,
  input: CreateProjectInput
): Promise<Project> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({
      tenant_id: tenantId,
      created_by: createdBy,
      name: input.name,
      key: input.key,
      description: input.description ?? null,
      repository: input.repository || null,
      technology: input.technology ?? [],
      environment: input.environment ?? null,
      status: input.status ?? 'active',
      priority: input.priority ?? 'medium',
      lead_id: input.leadId ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Project;
}

export async function updateProject(
  tenantId: string,
  id: string,
  patch: UpdateProjectInput
): Promise<Project | null> {
  const mapped: Record<string, unknown> = {};
  if (patch.name !== undefined) mapped.name = patch.name;
  if (patch.description !== undefined) mapped.description = patch.description;
  if (patch.repository !== undefined) mapped.repository = patch.repository || null;
  if (patch.technology !== undefined) mapped.technology = patch.technology;
  if (patch.environment !== undefined) mapped.environment = patch.environment;
  if (patch.status !== undefined) mapped.status = patch.status;
  if (patch.priority !== undefined) mapped.priority = patch.priority;
  if (patch.leadId !== undefined) mapped.lead_id = patch.leadId;

  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .update(mapped)
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as Project) ?? null;
}

export async function deleteProject(tenantId: string, id: string): Promise<boolean> {
  const { error, count } = await supabaseAdmin
    .from(TABLE)
    .delete({ count: 'exact' })
    .eq('tenant_id', tenantId)
    .eq('id', id);
  if (error) throw error;
  return (count ?? 0) > 0;
}
