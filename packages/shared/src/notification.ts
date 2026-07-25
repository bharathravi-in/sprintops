import { z } from 'zod';
import { uuid } from './common.js';

export const NOTIFICATION_KINDS = [
  'mention',
  'assignment',
  'comment',
  'blocker',
  'status_change',
] as const;
export const notificationKind = z.enum(NOTIFICATION_KINDS);
export type NotificationKind = z.infer<typeof notificationKind>;

export const notificationSchema = z.object({
  id: uuid,
  tenant_id: uuid,
  user_id: uuid,
  actor_id: uuid.nullable(),
  kind: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  entity_type: z.string().nullable(),
  entity_id: uuid.nullable(),
  read_at: z.string().nullable(),
  created_at: z.string(),
});
export type Notification = z.infer<typeof notificationSchema>;

/** Notification plus the actor's display name (returned by the API). */
export type NotificationWithActor = Notification & { actor_name: string | null };

// ── Global search ──────────────────────────────────────────────────────────
export interface SearchResultItem {
  kind: 'project' | 'feature' | 'comment' | 'sprint';
  id: string;
  title: string;
  subtitle: string | null;
  /** For features/comments: the project to navigate to. */
  project_id: string | null;
  /** For comments: the feature the comment belongs to. */
  feature_id: string | null;
  feature_type: string | null;
}

export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
}
