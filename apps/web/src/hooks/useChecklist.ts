import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checklistsApi } from '../services/checklists.js';

const featureKey = (featureId: string) => ['checklist', featureId];

export function useTemplates() {
  return useQuery({ queryKey: ['checklist-templates'], queryFn: checklistsApi.templates });
}

export function useFeatureChecklist(featureId: string) {
  return useQuery({
    queryKey: featureKey(featureId),
    queryFn: () => checklistsApi.forFeature(featureId),
    enabled: !!featureId,
  });
}

export function useChecklistMutations(featureId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: featureKey(featureId) });

  const add = useMutation({
    mutationFn: (label: string) => checklistsApi.addItem(featureId, label),
    onSuccess: invalidate,
  });
  const apply = useMutation({
    mutationFn: (templateId: string) => checklistsApi.applyTemplate(featureId, templateId),
    onSuccess: invalidate,
  });
  const toggle = useMutation({
    mutationFn: ({ itemId, isDone }: { itemId: string; isDone: boolean }) =>
      checklistsApi.toggle(itemId, isDone),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (itemId: string) => checklistsApi.remove(itemId),
    onSuccess: invalidate,
  });

  return { add, apply, toggle, remove };
}
