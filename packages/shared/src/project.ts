import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

export const PROJECT_STATUSES = ['planning', 'active', 'on_hold', 'completed', 'archived'] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export const projectStatus = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof projectStatus>;
export const priority = z.enum(PRIORITIES);
export type Priority = z.infer<typeof priority>;

export const projectSchema = baseEntitySchema.extend({
  name: z.string(),
  key: z.string(),
  description: z.string().nullable(),
  repository: z.string().nullable(),
  technology: z.array(z.string()),
  environment: z.string().nullable(),
  status: projectStatus,
  priority,
  lead_id: uuid.nullable(),
  created_by: uuid.nullable(),
});
export type Project = z.infer<typeof projectSchema>;

export const createProjectSchema = z.object({
  name: z.string().min(2).max(120),
  key: z
    .string()
    .min(2)
    .max(10)
    .regex(/^[A-Z0-9]+$/, 'Key must be uppercase letters/numbers, e.g. WEB'),
  description: z.string().max(2000).optional(),
  repository: z.string().url().optional().or(z.literal('')),
  technology: z.array(z.string()).max(20).optional(),
  environment: z.string().max(60).optional(),
  status: projectStatus.optional(),
  priority: priority.optional(),
  leadId: uuid.optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().omit({ key: true });
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
