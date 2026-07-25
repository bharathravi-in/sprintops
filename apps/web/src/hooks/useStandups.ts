import type { UpsertStandupEntryInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { standupsApi } from '../services/standups.js';

export function useStandups(projectId: string) {
  return useQuery({
    queryKey: ['standups', projectId],
    queryFn: () => standupsApi.listByProject(projectId),
    enabled: !!projectId,
  });
}

export function useStandup(id: string | null) {
  return useQuery({
    queryKey: ['standup', id],
    queryFn: () => standupsApi.get(id!),
    enabled: !!id,
  });
}

export function useStartStandup(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sprintId, date }: { sprintId: string; date?: string }) =>
      standupsApi.start(sprintId, date),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['standups', projectId] }),
  });
}

export function useUpsertEntry(standupId: string, projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertStandupEntryInput) => standupsApi.upsertEntry(standupId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['standup', standupId] });
      qc.invalidateQueries({ queryKey: ['standups', projectId] });
    },
  });
}
