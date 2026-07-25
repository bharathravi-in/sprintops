import type { CreateProjectInput, Project, UpdateProjectInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '../services/projects.js';

const KEY = ['projects'];

export function useProjects() {
  return useQuery({ queryKey: KEY, queryFn: projectsApi.list });
}

export function useProject(id: string) {
  return useQuery({ queryKey: [...KEY, id], queryFn: () => projectsApi.get(id), enabled: !!id });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateProjectInput }) =>
      projectsApi.update(id, patch),
    onSuccess: (p: Project) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: [...KEY, p.id] });
    },
  });
}
