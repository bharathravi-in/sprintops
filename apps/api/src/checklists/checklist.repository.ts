import type {
  ChecklistTemplate,
  ChecklistTemplateItem,
  FeatureChecklistItem,
} from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';

// ── Templates ───────────────────────────────────────────────────────────────
export async function listTemplates(tenantId: string): Promise<ChecklistTemplate[]> {
  const { data, error } = await supabaseAdmin
    .from('checklist_templates')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('name');
  if (error) throw error;
  return (data ?? []) as ChecklistTemplate[];
}

export async function templateItems(
  tenantId: string,
  templateId: string
): Promise<ChecklistTemplateItem[]> {
  const { data, error } = await supabaseAdmin
    .from('checklist_template_items')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('template_id', templateId)
    .order('position');
  if (error) throw error;
  return (data ?? []) as ChecklistTemplateItem[];
}

export async function insertTemplate(
  tenantId: string,
  createdBy: string,
  input: { name: string; tech?: string; description?: string; items: string[] }
): Promise<ChecklistTemplate> {
  const { data: tpl, error } = await supabaseAdmin
    .from('checklist_templates')
    .insert({
      tenant_id: tenantId,
      created_by: createdBy,
      name: input.name,
      tech: input.tech ?? null,
      description: input.description ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;

  const rows = input.items.map((label, i) => ({
    tenant_id: tenantId,
    template_id: tpl.id,
    label,
    position: i,
  }));
  const { error: itemsErr } = await supabaseAdmin.from('checklist_template_items').insert(rows);
  if (itemsErr) throw itemsErr;
  return tpl as ChecklistTemplate;
}

// ── Per-feature checklist ────────────────────────────────────────────────────
export async function listFeatureChecklist(
  tenantId: string,
  featureId: string
): Promise<FeatureChecklistItem[]> {
  const { data, error } = await supabaseAdmin
    .from('feature_checklists')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('feature_id', featureId)
    .order('position');
  if (error) throw error;
  return (data ?? []) as FeatureChecklistItem[];
}

export async function nextChecklistPosition(
  tenantId: string,
  featureId: string
): Promise<number> {
  const { count } = await supabaseAdmin
    .from('feature_checklists')
    .select('id', { count: 'exact', head: true })
    .eq('tenant_id', tenantId)
    .eq('feature_id', featureId);
  return count ?? 0;
}

export async function addChecklistItem(
  tenantId: string,
  featureId: string,
  label: string,
  position: number
): Promise<FeatureChecklistItem> {
  const { data, error } = await supabaseAdmin
    .from('feature_checklists')
    .insert({ tenant_id: tenantId, feature_id: featureId, label, position })
    .select('*')
    .single();
  if (error) throw error;
  return data as FeatureChecklistItem;
}

export async function addChecklistItems(
  tenantId: string,
  featureId: string,
  labels: string[],
  startPosition: number
): Promise<FeatureChecklistItem[]> {
  const rows = labels.map((label, i) => ({
    tenant_id: tenantId,
    feature_id: featureId,
    label,
    position: startPosition + i,
  }));
  const { data, error } = await supabaseAdmin.from('feature_checklists').insert(rows).select('*');
  if (error) throw error;
  return (data ?? []) as FeatureChecklistItem[];
}

export async function getChecklistItem(
  tenantId: string,
  itemId: string
): Promise<FeatureChecklistItem | null> {
  const { data, error } = await supabaseAdmin
    .from('feature_checklists')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('id', itemId)
    .maybeSingle();
  if (error) throw error;
  return (data as FeatureChecklistItem) ?? null;
}

export async function toggleChecklistItem(
  tenantId: string,
  itemId: string,
  isDone: boolean,
  doneBy: string
): Promise<FeatureChecklistItem | null> {
  const { data, error } = await supabaseAdmin
    .from('feature_checklists')
    .update({
      is_done: isDone,
      done_by: isDone ? doneBy : null,
      done_at: isDone ? new Date().toISOString() : null,
    })
    .eq('tenant_id', tenantId)
    .eq('id', itemId)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return (data as FeatureChecklistItem) ?? null;
}

export async function deleteChecklistItem(tenantId: string, itemId: string): Promise<boolean> {
  const { error, count } = await supabaseAdmin
    .from('feature_checklists')
    .delete({ count: 'exact' })
    .eq('tenant_id', tenantId)
    .eq('id', itemId);
  if (error) throw error;
  return (count ?? 0) > 0;
}
