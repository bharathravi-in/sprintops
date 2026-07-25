import type { CreateSprintInput, Sprint, UpdateSprintInput } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const sprintsApi = {
  async listByProject(projectId: string): Promise<Sprint[]> {
    const { data } = await apiClient.get<{ data: Sprint[] }>('/sprints', { params: { projectId } });
    return data.data;
  },
  async create(input: CreateSprintInput): Promise<Sprint> {
    const { data } = await apiClient.post<Sprint>('/sprints', input);
    return data;
  },
  async update(id: string, patch: UpdateSprintInput): Promise<Sprint> {
    const { data } = await apiClient.patch<Sprint>(`/sprints/${id}`, patch);
    return data;
  },
};
