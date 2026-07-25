import { z } from 'zod';
import { baseEntitySchema, uuid } from './common.js';

// ── Reusable templates ─────────────────────────────────────────────────────
export const checklistTemplateSchema = baseEntitySchema.extend({
  name: z.string(),
  tech: z.string().nullable(),
  description: z.string().nullable(),
});
export type ChecklistTemplate = z.infer<typeof checklistTemplateSchema>;

export const checklistTemplateItemSchema = baseEntitySchema.extend({
  template_id: uuid,
  label: z.string(),
  position: z.number(),
});
export type ChecklistTemplateItem = z.infer<typeof checklistTemplateItemSchema>;

export const createTemplateSchema = z.object({
  name: z.string().min(2).max(120),
  tech: z.string().max(60).optional(),
  description: z.string().max(500).optional(),
  items: z.array(z.string().min(1).max(200)).min(1),
});
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;

// ── Per-feature checklist items ────────────────────────────────────────────
export const featureChecklistItemSchema = baseEntitySchema.extend({
  feature_id: uuid,
  label: z.string(),
  is_done: z.boolean(),
  done_by: uuid.nullable(),
  done_at: z.string().nullable(),
  position: z.number(),
});
export type FeatureChecklistItem = z.infer<typeof featureChecklistItemSchema>;

export const addChecklistItemSchema = z.object({
  label: z.string().min(1).max(200),
});
export type AddChecklistItemInput = z.infer<typeof addChecklistItemSchema>;

export const toggleChecklistItemSchema = z.object({
  isDone: z.boolean(),
});
export type ToggleChecklistItemInput = z.infer<typeof toggleChecklistItemSchema>;

export const applyTemplateSchema = z.object({
  templateId: uuid,
});
export type ApplyTemplateInput = z.infer<typeof applyTemplateSchema>;
