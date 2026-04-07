import api, { ApiResponse } from '@/lib/api/axios';

export interface UserProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  avatarUrl: string | null;
  cityId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPayload {
  name?: string;
  phone?: string;
  avatarUrl?: string;
  cityId?: string;
}

export async function getMe(accessToken: string): Promise<UserProfile> {
  const { data } = await api.get<ApiResponse<UserProfile>>('/v1/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return data.data;
}

export async function updateMe(
  accessToken: string,
  payload: UpdateUserPayload
): Promise<UserProfile> {
  const { data } = await api.put<ApiResponse<UserProfile>>('/v1/users', payload, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return data.data;
}
