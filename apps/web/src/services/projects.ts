import type { CreateProjectInput, Project, UpdateProjectInput } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const projectsApi = {
  async list(): Promise<Project[]> {
    const { data } = await apiClient.get<{ data: Project[] }>('/projects');
    return data.data;
  },
  async get(id: string): Promise<Project> {
    const { data } = await apiClient.get<Project>(`/projects/${id}`);
    return data;
  },
  async create(input: CreateProjectInput): Promise<Project> {
    const { data } = await apiClient.post<Project>('/projects', input);
    return data;
  },
  async update(id: string, patch: UpdateProjectInput): Promise<Project> {
    const { data } = await apiClient.patch<Project>(`/projects/${id}`, patch);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/projects/${id}`);
  },
};
