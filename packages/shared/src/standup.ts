import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const STANDUP_STATUSES = ['scheduled', 'active', 'completed'] as const;
export const standupStatus = z.enum(STANDUP_STATUSES);
export type StandupStatus = z.infer<typeof standupStatus>;

export const standupSchema = baseEntitySchema.extend({
  project_id: uuid,
  sprint_id: uuid,
  standup_date: z.string(),
  reference: z.string(),
  status: standupStatus,
  facilitator_id: uuid.nullable(),
  notes: z.string().nullable(),
});
export type Standup = z.infer<typeof standupSchema>;

export const standupEntrySchema = baseEntitySchema.extend({
  standup_id: uuid,
  user_id: uuid,
  yesterday: z.string().nullable(),
  today: z.string().nullable(),
  blockers: z.string().nullable(),
});
export type StandupEntry = z.infer<typeof standupEntrySchema>;

/** A standup plus its entries + attendee names (returned by GET /standups/:id). */
export interface StandupDetail extends Standup {
  sprint_name: string | null;
  entries: (StandupEntry & { user_name: string })[];
}

/** Start (or reuse) a standup for a sprint on a date. */
export const createStandupSchema = z.object({
  sprintId: uuid,
  date: z.string().optional(), // defaults to today server-side
});
export type CreateStandupInput = z.infer<typeof createStandupSchema>;

/** Upsert the caller's own entry (Yesterday / Today / Blockers). */
export const upsertStandupEntrySchema = z.object({
  yesterday: z.string().max(2000).optional(),
  today: z.string().max(2000).optional(),
  blockers: z.string().max(2000).optional(),
});
export type UpsertStandupEntryInput = z.infer<typeof upsertStandupEntrySchema>;
