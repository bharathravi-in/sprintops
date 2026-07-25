import type { FeatureStatus } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export interface DashboardSummary {
  counts: { total: number; inProgress: number; delayed: number; blocked: number; done: number };
  velocityPoints: number;
  statusBreakdown: Record<FeatureStatus, number>;
  projects: number;
  activeSprint: { id: string; name: string; total: number; done: number } | null;
  recentActivity: {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    actor_name: string | null;
    created_at: string;
    metadata: Record<string, unknown>;
  }[];
}

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> {
    const { data } = await apiClient.get<DashboardSummary>('/dashboard/summary');
    return data;
  },
};
