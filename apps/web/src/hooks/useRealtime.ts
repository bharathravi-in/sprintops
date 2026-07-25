import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { tokenStore } from '../services/apiClient.js';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

/**
 * Connects to the realtime channel and invalidates the relevant React Query
 * caches when the server signals a change. Events are advisory — data is
 * always refetched through the API so RLS stays authoritative.
 */
export function useRealtime(enabled: boolean): void {
  const qc = useQueryClient();

  useEffect(() => {
    if (!enabled) return;
    const token = tokenStore.access;
    if (!token) return;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
    });
    socket.on('comment:changed', (p: { featureId?: string }) => {
      if (p?.featureId) qc.invalidateQueries({ queryKey: ['comments', p.featureId] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    });
    socket.on('feature:changed', (p: { projectId?: string }) => {
      if (p?.projectId) qc.invalidateQueries({ queryKey: ['features', p.projectId] });
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
    });
    socket.on('attachment:changed', (p: { featureId?: string }) => {
      if (p?.featureId) qc.invalidateQueries({ queryKey: ['attachments', p.featureId] });
    });
    socket.on('meeting:changed', (p: { projectId?: string }) => {
      if (p?.projectId) qc.invalidateQueries({ queryKey: ['meetings', p.projectId] });
    });
    socket.on('standup:changed', () => {
      qc.invalidateQueries({ queryKey: ['standup'] });
      qc.invalidateQueries({ queryKey: ['standups'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [enabled, qc]);
}
