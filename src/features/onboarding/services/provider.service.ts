import api, { ApiResponse } from '@/lib/api/axios';

export type ProviderModule = 'freela-em-casa' | 'bars-restaurants';

export interface AvailabilitySlot {
  key: string;
  label: string;
  active: boolean;
  start: string;
  end: string;
}

export interface ProviderProfile {
  id: string;
  userId: string;
  jobTitle?: string | null;
  bio?: string | null;
  cityId?: string | null;
  services?: string[];
  availability?: AvailabilitySlot[];
  avatarUrl?: string | null;
  providerGlobalId?: string | null;
}

export interface CreateProviderPayload {
  jobTitle?: string;
  bio?: string;
  cityId?: string;
  services?: string[];
  availability?: AvailabilitySlot[];
}

export interface City {
  id: string;
  name: string;
  state: string;
}

export async function createProviderProfile(
  payload: CreateProviderPayload,
  accessToken: string,
  module: ProviderModule = 'freela-em-casa',
): Promise<ProviderProfile> {
  const { data } = await api.post<ApiResponse<ProviderProfile>>(
    `/v1/${module}/providers`,
    payload,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getProviderById(
  id: string,
  accessToken: string,
  module: ProviderModule = 'freela-em-casa',
): Promise<ProviderProfile> {
  const { data } = await api.get<ApiResponse<ProviderProfile>>(
    `/v1/${module}/providers/${id}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function fetchProviderCities(
  accessToken: string,
  module: ProviderModule = 'freela-em-casa',
): Promise<City[]> {
  try {
    const { data } = await api.get<ApiResponse<City[]>>(
      `/v1/${module}/providers/cities`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    return data.data;
  } catch {
    return [];
  }
}
