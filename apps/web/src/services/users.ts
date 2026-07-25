import type { Role } from '@sprintops/shared';
import { apiClient } from './apiClient.js';

export interface Member {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  is_active: boolean;
}

export const usersApi = {
  async members(): Promise<Member[]> {
    const { data } = await apiClient.get<{ data: Member[] }>('/users/members');
    return data.data;
  },
};
