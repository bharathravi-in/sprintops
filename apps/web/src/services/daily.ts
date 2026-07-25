import type { CreateDailyUpdateInput, DailyUpdate } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const dailyApi = {
  async forFeature(featureId: string): Promise<DailyUpdate[]> {
    const { data } = await apiClient.get<{ data: DailyUpdate[] }>('/daily-updates', {
      params: { featureId },
    });
    return data.data;
  },
  async create(input: CreateDailyUpdateInput): Promise<DailyUpdate> {
    const { data } = await apiClient.post<DailyUpdate>('/daily-updates', input);
    return data;
  },
};
