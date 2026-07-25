import type { CreateMeetingNoteInput } from '@sprintops/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attachmentsApi, meetingsApi } from '../services/files.js';

export function useAttachments(featureId: string) {
  return useQuery({
    queryKey: ['attachments', featureId],
    queryFn: () => attachmentsApi.forFeature(featureId),
    enabled: !!featureId,
  });
}

export function useAttachmentMutations(featureId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['attachments', featureId] });
  const upload = useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(featureId, file),
    onSuccess: invalidate,
  });
  const addLink = useMutation({
    mutationFn: ({ fileName, url }: { fileName: string; url: string }) =>
      attachmentsApi.addLink(featureId, fileName, url),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => attachmentsApi.remove(id),
    onSuccess: invalidate,
  });
  return { upload, addLink, remove };
}

export function useMeetings(projectId: string) {
  return useQuery({
    queryKey: ['meetings', projectId],
    queryFn: () => meetingsApi.listByProject(projectId),
    enabled: !!projectId,
  });
}

export function useCreateMeeting(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMeetingNoteInput) => meetingsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meetings', projectId] }),
  });
}
