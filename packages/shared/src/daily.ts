import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const dailyUpdateSchema = baseEntitySchema.extend({
  user_id: uuid,
  feature_id: uuid.nullable(),
  update_date: z.string(),
  hours_worked: z.number().nullable(),
  completed: z.string().nullable(),
  pending: z.string().nullable(),
  blockers: z.string().nullable(),
  tomorrow_plan: z.string().nullable(),
  attachments: z.array(z.unknown()),
});
export type DailyUpdate = z.infer<typeof dailyUpdateSchema>;

export const createDailyUpdateSchema = z.object({
  featureId: uuid.optional(),
  updateDate: z.string().optional(), // defaults to today server-side
  hoursWorked: z.number().min(0).max(24).optional(),
  completed: z.string().max(2000).optional(),
  pending: z.string().max(2000).optional(),
  blockers: z.string().max(2000).optional(),
  tomorrowPlan: z.string().max(2000).optional(),
});
export type CreateDailyUpdateInput = z.infer<typeof createDailyUpdateSchema>;
