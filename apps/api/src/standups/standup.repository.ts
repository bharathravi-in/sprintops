import type { Standup, StandupDetail, UpsertStandupEntryInput } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

/** Sprint context needed to build a standup (project + reference prefix). */
export async function sprintContext(
  tenantId: string,
  sprintId: string
): Promise<{ projectId: string; sprintName: string; projectKey: string } | null> {
  const { data, error } = await supabaseAdmin
    .from('sprints')
    .select('name, project_id, projects(key)')
    .eq('tenant_id', tenantId)
    .eq('id', sprintId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // Supabase embeds the related row; key off it defensively.
  const projects = data.projects as { key?: string } | { key?: string }[] | null;
  const projectKey = Array.isArray(projects) ? projects[0]?.key : projects?.key;
  return { projectId: data.project_id as string, sprintName: data.name as string, projectKey: projectKey ?? 'PRJ' };
}

export async function findStandup(
  tenantId: string,
  sprintId: string,
  date: string
): Promise<Standup | null> {
  const { data, error } = await supabaseAdmin
    .from('standups')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('sprint_id', sprintId)
    .eq('standup_date', date)
    .maybeSingle();
  if (error) throw error;
  return (data as Standup) ?? null;
}

export async function insertStandup(
  tenantId: string,
  row: { projectId: string; sprintId: string; date: string; reference: string; facilitatorId: string }
): Promise<Standup> {
  const { data, error } = await supabaseAdmin
    .from('standups')
    .insert({
      tenant_id: tenantId,
      project_id: row.projectId,
      sprint_id: row.sprintId,
      standup_date: row.date,
      reference: row.reference,
      facilitator_id: row.facilitatorId,
      status: 'active',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Standup;
}

export async function listStandups(
  tenantId: string,
  projectId?: string
): Promise<(Standup & { sprint_name: string | null; entry_count: number })[]> {
  let q = supabaseAdmin
    .from('standups')
    .select('*, sprints(name), standup_entries(count)')
    .eq('tenant_id', tenantId);
  if (projectId) q = q.eq('project_id', projectId);
  const { data, error } = await q.order('standup_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => {
    const sprints = row.sprints as { name?: string } | { name?: string }[] | null;
    const sprintName = Array.isArray(sprints) ? sprints[0]?.name : sprints?.name;
    const counts = row.standup_entries as { count: number }[] | null;
    const { sprints: _s, standup_entries: _e, ...rest } = row as Record<string, unknown>;
    return {
      ...(rest as unknown as Standup),
      sprint_name: sprintName ?? null,
      entry_count: counts?.[0]?.count ?? 0,
    };
  });
}

export async function getStandupWithEntries(
  tenantId: string,
  id: string
): Promise<StandupDetail | null> {
  const { data, error } = await supabaseAdmin
    .from('standups')
    .select('*, sprints(name), standup_entries(*, users(full_name))')
    .eq('tenant_id', tenantId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const sprints = data.sprints as { name?: string } | { name?: string }[] | null;
  const sprintName = Array.isArray(sprints) ? sprints[0]?.name : sprints?.name;
  const rawEntries = (data.standup_entries as Record<string, unknown>[]) ?? [];
  const entries = rawEntries.map((e) => {
    const users = e.users as { full_name?: string } | { full_name?: string }[] | null;
    const userName = Array.isArray(users) ? users[0]?.full_name : users?.full_name;
    const { users: _u, ...rest } = e;
    return { ...(rest as StandupDetail['entries'][number]), user_name: userName ?? 'Unknown' };
  });

  const { sprints: _s, standup_entries: _e, ...rest } = data as Record<string, unknown>;
  return { ...(rest as unknown as Standup), sprint_name: sprintName ?? null, entries };
}

export async function upsertEntry(
  tenantId: string,
  standupId: string,
  userId: string,
  input: UpsertStandupEntryInput
): Promise<void> {
  const { error } = await supabaseAdmin.from('standup_entries').upsert(
    {
      tenant_id: tenantId,
      standup_id: standupId,
      user_id: userId,
      yesterday: input.yesterday ?? null,
      today: input.today ?? null,
      blockers: input.blockers ?? null,
    },
    { onConflict: 'standup_id,user_id' }
  );
  if (error) throw error;
}
