import type {
  CreateFeatureInput,
  Feature,
  MoveFeatureInput,
  UpdateFeatureInput,
} from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { featuresApi } from '../services/features.js';

const key = (projectId: string) => ['features', projectId];

export function useFeatures(projectId: string) {
  return useQuery({
    queryKey: key(projectId),
    queryFn: () => featuresApi.listByProject(projectId),
    enabled: !!projectId,
  });
}

export function useCreateFeature(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateFeatureInput) => featuresApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

export function useUpdateFeature(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateFeatureInput }) =>
      featuresApi.update(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

/** Optimistic board move so drag-drop feels instant. */
export function useMoveFeature(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, move }: { id: string; move: MoveFeatureInput }) =>
      featuresApi.move(id, move),
    onMutate: async ({ id, move }) => {
      await qc.cancelQueries({ queryKey: key(projectId) });
      const prev = qc.getQueryData<Feature[]>(key(projectId));
      qc.setQueryData<Feature[]>(key(projectId), (old) =>
        (old ?? []).map((f) =>
          f.id === id ? { ...f, status: move.status, position: move.position } : f
        )
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key(projectId), ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}
