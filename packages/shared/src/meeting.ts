import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const MEETING_KINDS = ['planning', 'review', 'retro', 'other'] as const;
export const meetingKind = z.enum(MEETING_KINDS);
export type MeetingKind = z.infer<typeof meetingKind>;

export const MEETING_KIND_META: Record<MeetingKind, { label: string; color: string }> = {
  planning: { label: 'Sprint Planning', color: '#0052cc' },
  review: { label: 'Sprint Review', color: '#36b37e' },
  retro: { label: 'Retrospective', color: '#8777d9' },
  other: { label: 'Other', color: '#6b778c' },
};

export const meetingNoteSchema = baseEntitySchema.extend({
  project_id: uuid,
  sprint_id: uuid.nullable(),
  kind: meetingKind,
  title: z.string(),
  meeting_date: z.string(),
  attendees: z.array(uuid),
  agenda: z.string().nullable(),
  notes: z.string().nullable(),
  action_items: z.string().nullable(),
  created_by: uuid.nullable(),
});
export type MeetingNote = z.infer<typeof meetingNoteSchema>;

export const createMeetingNoteSchema = z.object({
  projectId: uuid,
  sprintId: uuid.optional(),
  kind: meetingKind,
  title: z.string().min(2).max(200),
  meetingDate: z.string().optional(),
  attendees: z.array(uuid).max(50).optional(),
  agenda: z.string().max(5000).optional(),
  notes: z.string().max(20000).optional(),
  actionItems: z.string().max(5000).optional(),
});
export type CreateMeetingNoteInput = z.infer<typeof createMeetingNoteSchema>;

export const updateMeetingNoteSchema = createMeetingNoteSchema.partial().omit({ projectId: true });
export type UpdateMeetingNoteInput = z.infer<typeof updateMeetingNoteSchema>;
