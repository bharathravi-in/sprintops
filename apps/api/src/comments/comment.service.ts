import type {
  CommentWithAuthor,
  CreateCommentInput,
  UpdateCommentFlagsInput,
} from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { getFeature } from '../features/feature.repository.js';
import { recordActivity } from '../services/activity.service.js';
import { notify } from '../notifications/notification.service.js';
import { emitToTenant } from '../realtime/socket.js';
import { forbidden, notFound } from '../utils/errors.js';

function mapAuthor(row: Record<string, unknown>): CommentWithAuthor {
  const author = row.author as { full_name?: string } | { full_name?: string }[] | null;
  const name = Array.isArray(author) ? author[0]?.full_name : author?.full_name;
  const { author: _a, ...rest } = row;
  return { ...(rest as CommentWithAuthor), author_name: name ?? 'Unknown' };
}

export async function listComments(
  tenantId: string,
  featureId: string
): Promise<CommentWithAuthor[]> {
  const { data, error } = await supabaseAdmin
    .from('comments')
    .select('*, author:users!comments_author_id_fkey(full_name)')
    .eq('tenant_id', tenantId)
    .eq('feature_id', featureId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => mapAuthor(r as Record<string, unknown>));
}

export async function createComment(
  tenantId: string,
  authorId: string,
  authorName: string,
  featureId: string,
  input: CreateCommentInput
): Promise<CommentWithAuthor> {
  const feature = await getFeature(tenantId, featureId);
  if (!feature) throw notFound('Issue not found');

  const { data, error } = await supabaseAdmin
    .from('comments')
    .insert({
      tenant_id: tenantId,
      feature_id: featureId,
      author_id: authorId,
      body: input.body,
      mentions: input.mentions ?? [],
    })
    .select('*, author:users!comments_author_id_fkey(full_name)')
    .single();
  if (error) throw error;

  await recordActivity(tenantId, authorId, {
    entityType: 'feature',
    entityId: featureId,
    action: 'comment_added',
    metadata: { key: feature.feature_key },
  });

  emitToTenant(tenantId, 'comment:changed', { featureId });

  const ref = `${feature.feature_key ?? 'Issue'} · ${feature.title}`;
  // Notify mentioned users…
  for (const userId of input.mentions ?? []) {
    await notify(tenantId, {
      userId,
      actorId: authorId,
      kind: 'mention',
      title: `${authorName} mentioned you on ${ref}`,
      body: input.body.slice(0, 200),
      entityType: 'feature',
      entityId: featureId,
    });
  }
  // …and the assignee (if not already mentioned).
  if (feature.assignee_id && !(input.mentions ?? []).includes(feature.assignee_id)) {
    await notify(tenantId, {
      userId: feature.assignee_id,
      actorId: authorId,
      kind: 'comment',
      title: `${authorName} commented on ${ref}`,
      body: input.body.slice(0, 200),
      entityType: 'feature',
      entityId: featureId,
    });
  }

  return mapAuthor(data as Record<string, unknown>);
}

export async function updateFlags(
  tenantId: string,
  actorId: string,
  isManager: boolean,
  commentId: string,
  input: UpdateCommentFlagsInput
): Promise<CommentWithAuthor> {
  const { data: existing, error: findErr } = await supabaseAdmin
    .from('comments')
    .select('author_id')
    .eq('tenant_id', tenantId)
    .eq('id', commentId)
    .maybeSingle();
  if (findErr) throw findErr;
  if (!existing) throw notFound('Comment not found');
  if (!isManager && existing.author_id !== actorId) {
    throw forbidden('Only the author or a manager can update this comment.');
  }

  const patch: Record<string, unknown> = {};
  if (input.isResolved !== undefined) patch.is_resolved = input.isResolved;
  if (input.isPinned !== undefined) patch.is_pinned = input.isPinned;

  const { data, error } = await supabaseAdmin
    .from('comments')
    .update(patch)
    .eq('tenant_id', tenantId)
    .eq('id', commentId)
    .select('*, author:users!comments_author_id_fkey(full_name)')
    .single();
  if (error) throw error;
  return mapAuthor(data as Record<string, unknown>);
}
