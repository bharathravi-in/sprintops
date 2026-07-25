import type {
  ChecklistTemplate,
  CreateTemplateInput,
  FeatureChecklistItem,
} from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const checklistsApi = {
  async templates(): Promise<ChecklistTemplate[]> {
    const { data } = await apiClient.get<{ data: ChecklistTemplate[] }>('/checklists/templates');
    return data.data;
  },
  async createTemplate(input: CreateTemplateInput): Promise<ChecklistTemplate> {
    const { data } = await apiClient.post<ChecklistTemplate>('/checklists/templates', input);
    return data;
  },
  async forFeature(featureId: string): Promise<FeatureChecklistItem[]> {
    const { data } = await apiClient.get<{ data: FeatureChecklistItem[] }>(
      `/checklists/feature/${featureId}`
    );
    return data.data;
  },
  async addItem(featureId: string, label: string): Promise<FeatureChecklistItem> {
    const { data } = await apiClient.post<FeatureChecklistItem>(`/checklists/feature/${featureId}`, {
      label,
    });
    return data;
  },
  async applyTemplate(featureId: string, templateId: string): Promise<FeatureChecklistItem[]> {
    const { data } = await apiClient.post<{ data: FeatureChecklistItem[] }>(
      `/checklists/feature/${featureId}/apply-template`,
      { templateId }
    );
    return data.data;
  },
  async toggle(itemId: string, isDone: boolean): Promise<FeatureChecklistItem> {
    const { data } = await apiClient.patch<FeatureChecklistItem>(`/checklists/item/${itemId}`, {
      isDone,
    });
    return data;
  },
  async remove(itemId: string): Promise<void> {
    await apiClient.delete(`/checklists/item/${itemId}`);
  },
};
