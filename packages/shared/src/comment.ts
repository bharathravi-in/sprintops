import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const commentSchema = baseEntitySchema.extend({
  feature_id: uuid,
  author_id: uuid,
  body: z.string(),
  mentions: z.array(uuid),
  is_resolved: z.boolean(),
  is_pinned: z.boolean(),
});
export type Comment = z.infer<typeof commentSchema>;

/** Comment plus the author's display name (returned by the API). */
export type CommentWithAuthor = Comment & { author_name: string };

export const createCommentSchema = z.object({
  body: z.string().min(1).max(5000),
  /** User ids extracted from @mentions by the client; server notifies them. */
  mentions: z.array(uuid).max(20).optional(),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const updateCommentFlagsSchema = z.object({
  isResolved: z.boolean().optional(),
  isPinned: z.boolean().optional(),
});
export type UpdateCommentFlagsInput = z.infer<typeof updateCommentFlagsSchema>;
