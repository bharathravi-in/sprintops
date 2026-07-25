import type { CreateDailyUpdateInput, DailyUpdate } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

const TABLE = 'daily_updates';

export interface DailyFilter {
  userId?: string;
  featureId?: string;
}

export async function listDailyUpdates(
  tenantId: string,
  filter: DailyFilter
): Promise<DailyUpdate[]> {
  let q = supabaseAdmin.from(TABLE).select('*').eq('tenant_id', tenantId);
  if (filter.userId) q = q.eq('user_id', filter.userId);
  if (filter.featureId) q = q.eq('feature_id', filter.featureId);
  const { data, error } = await q
    .order('update_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DailyUpdate[];
}

export async function insertDailyUpdate(
  tenantId: string,
  userId: string,
  input: CreateDailyUpdateInput
): Promise<DailyUpdate> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .insert({
      tenant_id: tenantId,
      user_id: userId,
      feature_id: input.featureId ?? null,
      update_date: input.updateDate ?? new Date().toISOString().slice(0, 10),
      hours_worked: input.hoursWorked ?? null,
      completed: input.completed ?? null,
      pending: input.pending ?? null,
      blockers: input.blockers ?? null,
      tomorrow_plan: input.tomorrowPlan ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as DailyUpdate;
}
