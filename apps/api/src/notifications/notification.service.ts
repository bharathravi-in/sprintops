import type { NotificationWithActor } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { enqueueEmail } from '../jobs/queue.js';
import { emitToUser } from '../realtime/socket.js';
import { logger } from '../utils/logger.js';

export interface NotifyInput {
  userId: string; // recipient
  actorId?: string | null;
  kind: string;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
}

/**
 * Write an in-app notification. Best-effort (never breaks the main mutation);
 * skips self-notifications. Email fan-out becomes a BullMQ job later in P2.
 */
export async function notify(tenantId: string, input: NotifyInput): Promise<void> {
  if (input.actorId && input.actorId === input.userId) return;
  const { error } = await supabaseAdmin.from('notifications').insert({
    tenant_id: tenantId,
    user_id: input.userId,
    actor_id: input.actorId ?? null,
    kind: input.kind,
    title: input.title,
    body: input.body ?? null,
    entity_type: input.entityType ?? null,
    entity_id: input.entityId ?? null,
  });
  if (error) {
    logger.warn({ error, input }, 'Failed to write notification');
    return;
  }

  // Push live to the recipient's socket…
  emitToUser(input.userId, 'notification:new', { kind: input.kind, title: input.title });

  // …and queue an email digest entry (dev: logged by the worker).
  const { data: recipient } = await supabaseAdmin
    .from('users')
    .select('email')
    .eq('id', input.userId)
    .maybeSingle();
  if (recipient?.email) {
    await enqueueEmail({
      to: recipient.email,
      subject: input.title,
      text: `${input.title}\n\n${input.body ?? ''}`.trim(),
    });
  }
}

export async function listForUser(
  tenantId: string,
  userId: string,
  limit = 30
): Promise<NotificationWithActor[]> {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*, actor:users!notifications_actor_id_fkey(full_name)')
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((row) => {
    const actor = row.actor as { full_name?: string } | { full_name?: string }[] | null;
    const name = Array.isArray(actor) ? actor[0]?.full_name : actor?.full_name;
    const { actor: _a, ...rest } = row as Record<string, unknown>;
    return { ...(rest as NotificationWithActor), actor_name: name ?? null };
  });
}

export async function unreadCount(tenantId: string, userId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .is('read_at', null);
  if (error) throw error;
  return count ?? 0;
}

export async function markRead(
  tenantId: string,
  userId: string,
  id?: string
): Promise<void> {
  let q = supabaseAdmin
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('tenant_id', tenantId)
    .eq('user_id', userId)
    .is('read_at', null);
  if (id) q = q.eq('id', id);
  const { error } = await q;
  if (error) throw error;
}
