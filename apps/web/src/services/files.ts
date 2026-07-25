import type { AttachmentWithUrl, CreateMeetingNoteInput, MeetingNote } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export const attachmentsApi = {
  async forFeature(featureId: string): Promise<AttachmentWithUrl[]> {
    const { data } = await apiClient.get<{ data: AttachmentWithUrl[] }>(
      `/attachments/feature/${featureId}`
    );
    return data.data;
  },
  async upload(featureId: string, file: File): Promise<AttachmentWithUrl> {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post<AttachmentWithUrl>(
      `/attachments/feature/${featureId}`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },
  async addLink(featureId: string, fileName: string, url: string): Promise<AttachmentWithUrl> {
    const { data } = await apiClient.post<AttachmentWithUrl>(
      `/attachments/feature/${featureId}/link`,
      { fileName, url }
    );
    return data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/attachments/${id}`);
  },
};

export const meetingsApi = {
  async listByProject(projectId: string): Promise<MeetingNote[]> {
    const { data } = await apiClient.get<{ data: MeetingNote[] }>('/meetings', {
      params: { projectId },
    });
    return data.data;
  },
  async create(input: CreateMeetingNoteInput): Promise<MeetingNote> {
    const { data } = await apiClient.post<MeetingNote>('/meetings', input);
    return data;
  },
};
