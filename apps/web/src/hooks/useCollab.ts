import type { CreateCommentInput, UpdateCommentFlagsInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activitiesApi,
  commentsApi,
  notificationsApi,
  searchApi,
} from '../services/collab.js';

// ── Comments ────────────────────────────────────────────────────────────────
export function useComments(featureId: string) {
  return useQuery({
    queryKey: ['comments', featureId],
    queryFn: () => commentsApi.forFeature(featureId),
    enabled: !!featureId,
  });
}

export function useCommentMutations(featureId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['comments', featureId] });
  const add = useMutation({
    mutationFn: (input: CreateCommentInput) => commentsApi.create(featureId, input),
    onSuccess: invalidate,
  });
  const flag = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCommentFlagsInput }) =>
      commentsApi.updateFlags(id, input),
    onSuccess: invalidate,
  });
  return { add, flag };
}

// ── Notifications (pushed live via useRealtime; poll only as a safety net) ──
export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    refetchInterval: 5 * 60_000,
  });
}

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled,
  });
}

export function useReadAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.readAll,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });
}

// ── Activity timeline ───────────────────────────────────────────────────────
export function useEntityActivity(entityType: string, entityId: string) {
  return useQuery({
    queryKey: ['activity', entityType, entityId],
    queryFn: () => activitiesApi.forEntity(entityType, entityId),
    enabled: !!entityId,
  });
}

// ── Global search ───────────────────────────────────────────────────────────
export function useGlobalSearch(q: string) {
  return useQuery({
    queryKey: ['search', q],
    queryFn: () => searchApi.query(q),
    enabled: q.trim().length >= 2,
    staleTime: 10_000,
  });
}
