import type { Standup, StandupDetail, UpsertStandupEntryInput } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export type StandupListItem = Standup & { sprint_name: string | null; entry_count: number };

export const standupsApi = {
  async listByProject(projectId: string): Promise<StandupListItem[]> {
    const { data } = await apiClient.get<{ data: StandupListItem[] }>('/standups', {
      params: { projectId },
    });
    return data.data;
  },
  async get(id: string): Promise<StandupDetail> {
    const { data } = await apiClient.get<StandupDetail>(`/standups/${id}`);
    return data;
  },
  async start(sprintId: string, date?: string): Promise<Standup> {
    const { data } = await apiClient.post<Standup>('/standups', { sprintId, date });
    return data;
  },
  async upsertEntry(standupId: string, input: UpsertStandupEntryInput): Promise<StandupDetail> {
    const { data } = await apiClient.post<StandupDetail>(`/standups/${standupId}/entries`, input);
    return data;
  },
};
