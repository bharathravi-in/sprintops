import type {
  CreateFeatureInput,
  Feature,
  MoveFeatureInput,
  UpdateFeatureInput,
} from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const featuresApi = {
  async listByProject(projectId: string): Promise<Feature[]> {
    const { data } = await apiClient.get<{ data: Feature[] }>('/features', {
      params: { projectId },
    });
    return data.data;
  },
  async create(input: CreateFeatureInput): Promise<Feature> {
    const { data } = await apiClient.post<Feature>('/features', input);
    return data;
  },
  async update(id: string, patch: UpdateFeatureInput): Promise<Feature> {
    const { data } = await apiClient.patch<Feature>(`/features/${id}`, patch);
    return data;
  },
  async move(id: string, move: MoveFeatureInput): Promise<Feature> {
    const { data } = await apiClient.patch<Feature>(`/features/${id}/move`, move);
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/features/${id}`);
  },
};
