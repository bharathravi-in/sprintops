import type { CreateSprintInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sprintsApi } from '../services/sprints.js';
import { usersApi } from '../services/users.js';

export function useSprints(projectId: string) {
  return useQuery({
    queryKey: ['sprints', projectId],
    queryFn: () => sprintsApi.listByProject(projectId),
    enabled: !!projectId,
  });
}

export function useCreateSprint(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSprintInput) => sprintsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sprints', projectId] }),
  });
}

export function useMembers() {
  return useQuery({ queryKey: ['members'], queryFn: usersApi.members, staleTime: 5 * 60_000 });
}
