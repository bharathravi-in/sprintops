import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const SPRINT_STATUSES = ['planned', 'active', 'completed'] as const;
export const sprintStatus = z.enum(SPRINT_STATUSES);
export type SprintStatus = z.infer<typeof sprintStatus>;

export const sprintSchema = baseEntitySchema.extend({
  project_id: uuid,
  name: z.string(),
  goal: z.string().nullable(),
  start_date: z.string().nullable(),
  end_date: z.string().nullable(),
  capacity_points: z.number().nullable(),
  status: sprintStatus,
});
export type Sprint = z.infer<typeof sprintSchema>;

export const createSprintSchema = z.object({
  projectId: uuid,
  name: z.string().min(2).max(120),
  goal: z.string().max(1000).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  capacityPoints: z.number().nonnegative().optional(),
  status: sprintStatus.optional(),
});
export type CreateSprintInput = z.infer<typeof createSprintSchema>;

export const updateSprintSchema = createSprintSchema.partial().omit({ projectId: true });
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;
