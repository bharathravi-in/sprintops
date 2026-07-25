import type {
  CommentWithAuthor,
  CreateCommentInput,
  NotificationWithActor,
  SearchResponse,
  UpdateCommentFlagsInput,
} from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export interface ActivityItem {
  id: string;
  action: string;
  actor_name: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const commentsApi = {
  async forFeature(featureId: string): Promise<CommentWithAuthor[]> {
    const { data } = await apiClient.get<{ data: CommentWithAuthor[] }>(
      `/comments/feature/${featureId}`
    );
    return data.data;
  },
  async create(featureId: string, input: CreateCommentInput): Promise<CommentWithAuthor> {
    const { data } = await apiClient.post<CommentWithAuthor>(`/comments/feature/${featureId}`, input);
    return data;
  },
  async updateFlags(id: string, input: UpdateCommentFlagsInput): Promise<CommentWithAuthor> {
    const { data } = await apiClient.patch<CommentWithAuthor>(`/comments/${id}`, input);
    return data;
  },
};

export const notificationsApi = {
  async list(): Promise<NotificationWithActor[]> {
    const { data } = await apiClient.get<{ data: NotificationWithActor[] }>('/notifications');
    return data.data;
  },
  async unreadCount(): Promise<number> {
    const { data } = await apiClient.get<{ count: number }>('/notifications/unread-count');
    return data.count;
  },
  async readAll(): Promise<void> {
    await apiClient.post('/notifications/read-all');
  },
};

export const activitiesApi = {
  async forEntity(entityType: string, entityId: string): Promise<ActivityItem[]> {
    const { data } = await apiClient.get<{ data: ActivityItem[] }>(
      `/activities/${entityType}/${entityId}`
    );
    return data.data;
  },
};

export const searchApi = {
  async query(q: string): Promise<SearchResponse> {
    const { data } = await apiClient.get<SearchResponse>('/search', { params: { q } });
    return data;
  },
};
