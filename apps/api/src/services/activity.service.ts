import { supabaseAdmin } from '../config/supabase.js';
import { logger } from '../utils/logger.js';

export interface ActivityInput {
  entityType: string; // 'project' | 'sprint' | 'feature' | …
  entityId?: string;
  action: string; // 'created' | 'assigned' | 'checklist_updated' | …
  metadata?: Record<string, unknown>;
}

/**
 * Append to the tenant activity timeline. Best-effort: a logging failure must
 * never break the primary mutation, so errors are swallowed with a warning.
 * (Phase 2 surfaces this feed in the UI and fans out notifications.)
 */
export async function recordActivity(
  tenantId: string,
  actorId: string | null,
  input: ActivityInput
): Promise<void> {
  const { error } = await supabaseAdmin.from('activities').insert({
    tenant_id: tenantId,
    actor_id: actorId,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    action: input.action,
    metadata: input.metadata ?? {},
  });
  if (error) logger.warn({ error, input }, 'Failed to record activity');
}
