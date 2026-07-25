import type { Feature, FeatureStatus } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

export interface DashboardSummary {
  counts: {
    total: number;
    inProgress: number;
    delayed: number;
    blocked: number;
    done: number;
  };
  velocityPoints: number;
  statusBreakdown: Record<FeatureStatus, number>;
  projects: number;
  activeSprint: { id: string; name: string; total: number; done: number } | null;
  recentActivity: {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    actor_name: string | null;
    created_at: string;
    metadata: Record<string, unknown>;
  }[];
}

const EMPTY_BREAKDOWN: Record<FeatureStatus, number> = {
  backlog: 0,
  todo: 0,
  in_progress: 0,
  in_review: 0,
  qa: 0,
  done: 0,
  blocked: 0,
};

/** Aggregates the tenant's live delivery metrics for the dashboard. */
export async function getSummary(tenantId: string): Promise<DashboardSummary> {
  const today = new Date().toISOString().slice(0, 10);

  const [{ data: featureRows }, { count: projectCount }, { data: sprintRows }, { data: activityRows }] =
    await Promise.all([
      supabaseAdmin
        .from('features')
        .select('status, story_points, due_date, sprint_id')
        .eq('tenant_id', tenantId),
      supabaseAdmin
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
      supabaseAdmin
        .from('sprints')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('status', 'active')
        .order('start_date', { ascending: false })
        .limit(1),
      supabaseAdmin
        .from('activities')
        .select('id, action, entity_type, entity_id, created_at, metadata, actor_id')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(8),
    ]);

  const features = (featureRows ?? []) as Pick<
    Feature,
    'status' | 'story_points' | 'due_date' | 'sprint_id'
  >[];

  const statusBreakdown = { ...EMPTY_BREAKDOWN };
  let velocityPoints = 0;
  let delayed = 0;
  for (const f of features) {
    statusBreakdown[f.status] += 1;
    if (f.status === 'done') velocityPoints += f.story_points ?? 0;
    if (f.due_date && f.due_date < today && f.status !== 'done') delayed += 1;
  }

  const active = sprintRows?.[0];
  const activeSprint = active
    ? {
        id: active.id as string,
        name: active.name as string,
        total: features.filter((f) => f.sprint_id === active.id).length,
        done: features.filter((f) => f.sprint_id === active.id && f.status === 'done').length,
      }
    : null;

  // Resolve actor names for the activity feed.
  const actorIds = [...new Set((activityRows ?? []).map((a) => a.actor_id).filter(Boolean))];
  const names = new Map<string, string>();
  if (actorIds.length) {
    const { data: users } = await supabaseAdmin
      .from('users')
      .select('id, full_name')
      .in('id', actorIds as string[]);
    for (const u of users ?? []) names.set(u.id, u.full_name);
  }

  return {
    counts: {
      total: features.length,
      inProgress: statusBreakdown.in_progress,
      delayed,
      blocked: statusBreakdown.blocked,
      done: statusBreakdown.done,
    },
    velocityPoints,
    statusBreakdown,
    projects: projectCount ?? 0,
    activeSprint,
    recentActivity: (activityRows ?? []).map((a) => ({
      id: a.id,
      action: a.action,
      entity_type: a.entity_type,
      entity_id: a.entity_id,
      actor_name: a.actor_id ? (names.get(a.actor_id) ?? null) : null,
      created_at: a.created_at,
      metadata: (a.metadata as Record<string, unknown>) ?? {},
    })),
  };
}
