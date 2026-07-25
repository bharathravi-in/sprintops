import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';
import { priority } from './project.js';

export const FEATURE_STATUSES = [
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'qa',
  'done',
  'blocked',
] as const;
export const featureStatus = z.enum(FEATURE_STATUSES);
export type FeatureStatus = z.infer<typeof featureStatus>;

/** Human labels + board column order for the feature statuses. */
export const FEATURE_STATUS_META: Record<FeatureStatus, { label: string; order: number }> = {
  backlog: { label: 'Backlog', order: 0 },
  todo: { label: 'To Do', order: 1 },
  in_progress: { label: 'In Progress', order: 2 },
  in_review: { label: 'In Review', order: 3 },
  qa: { label: 'QA', order: 4 },
  done: { label: 'Done', order: 5 },
  blocked: { label: 'Blocked', order: 6 },
};

export const COMPLEXITIES = ['xs', 's', 'm', 'l', 'xl'] as const;
export const complexity = z.enum(COMPLEXITIES);
export type Complexity = z.infer<typeof complexity>;

export const featureSchema = baseEntitySchema.extend({
  project_id: uuid,
  sprint_id: uuid.nullable(),
  feature_key: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  acceptance_criteria: z.string().nullable(),
  status: featureStatus,
  priority,
  complexity: complexity.nullable(),
  story_points: z.number().nullable(),
  estimated_hours: z.number().nullable(),
  actual_hours: z.number().nullable(),
  module: z.string().nullable(),
  assignee_id: uuid.nullable(),
  reviewer_id: uuid.nullable(),
  start_date: z.string().nullable(),
  due_date: z.string().nullable(),
  repository: z.string().nullable(),
  branch: z.string().nullable(),
  pr_link: z.string().nullable(),
  build_url: z.string().nullable(),
  deployment_url: z.string().nullable(),
  position: z.number(),
});
export type Feature = z.infer<typeof featureSchema>;

export const createFeatureSchema = z.object({
  projectId: uuid,
  sprintId: uuid.optional(),
  title: z.string().min(2).max(200),
  description: z.string().max(5000).optional(),
  acceptanceCriteria: z.string().max(5000).optional(),
  status: featureStatus.optional(),
  priority: priority.optional(),
  complexity: complexity.optional(),
  storyPoints: z.number().nonnegative().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  module: z.string().max(120).optional(),
  assigneeId: uuid.optional(),
  reviewerId: uuid.optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  repository: z.string().optional(),
  branch: z.string().optional(),
  prLink: z.string().optional(),
  buildUrl: z.string().optional(),
  deploymentUrl: z.string().optional(),
});
export type CreateFeatureInput = z.infer<typeof createFeatureSchema>;

export const updateFeatureSchema = createFeatureSchema.partial().omit({ projectId: true });
export type UpdateFeatureInput = z.infer<typeof updateFeatureSchema>;

/** Board drag-drop: move a feature to a status at a fractional position. */
export const moveFeatureSchema = z.object({
  status: featureStatus,
  position: z.number(),
});
export type MoveFeatureInput = z.infer<typeof moveFeatureSchema>;
