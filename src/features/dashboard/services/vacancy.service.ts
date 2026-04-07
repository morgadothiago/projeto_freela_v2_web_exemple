import api, { ApiResponse } from '@/lib/api/axios';

export interface Vacancy {
  id: string;
  contractorId: string;
  title: string;
  description?: string;
  serviceType: string;
  date: string;
  startTime: string;
  endTime: string;
  payment: number;
  totalAmountInCents?: number;
  address?: string;
  cityId?: string;
  status: 'OPEN' | 'FILLED' | 'CLOSED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface CreateVacancyPayload {
  title: string;
  serviceType: string;
  date: string;
  startTime: string;
  endTime: string;
  description?: string;
  address?: string;
}

export type VacancyModule = 'freela-em-casa' | 'bars-restaurants';

export async function createVacancy(
  payload: CreateVacancyPayload,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Vacancy> {
  const { data } = await api.post<ApiResponse<Vacancy>>(
    `/v1/${module}/vacancies`,
    payload,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getContractorVacancies(
  contractorId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Vacancy[]> {
  const { data } = await api.get<ApiResponse<Vacancy[]>>(
    `/v1/${module}/vacancies/contractors/${contractorId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getVacancyById(
  id: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Vacancy> {
  const { data } = await api.get<ApiResponse<Vacancy>>(
    `/v1/${module}/vacancies/${id}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

// ─── Candidacies ──────────────────────────────────────────────────────────────

export interface CandidacyProvider {
  id: string;
  userId?: string;
  name?: string;
  jobTitle?: string;
  bio?: string;
  avatarUrl?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  jobCount?: number | null;
}

export interface Candidacy {
  id: string;
  vacancyId: string;
  vacancyServiceId?: string;
  providerId?: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  provider?: CandidacyProvider;
  createdAt?: string;
  updatedAt?: string;
}

export async function getCandidaciesForVacancy(
  vacancyId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Candidacy[]> {
  const { data } = await api.get<ApiResponse<Candidacy[]>>(
    `/v1/${module}/candidacies/vacancies/${vacancyId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function acceptCandidacy(
  candidacyId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Candidacy> {
  const { data } = await api.patch<ApiResponse<Candidacy>>(
    `/v1/${module}/candidacies/accept`,
    { candidacyId },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function rejectCandidacy(
  candidacyId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Candidacy> {
  const { data } = await api.patch<ApiResponse<Candidacy>>(
    `/v1/${module}/candidacies/reject`,
    { candidacyId },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

// ─── Provider endpoints ───────────────────────────────────────────────────────

export interface ProviderJob {
  id: string;
  vacancyId?: string;
  title?: string;
  serviceType?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  payment?: number;
  totalAmountInCents?: number;
  address?: string;
  status?: string;
}

export async function getOpenVacancies(
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Vacancy[]> {
  const { data } = await api.get<ApiResponse<Vacancy[]>>(
    `/v1/${module}/vacancies`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getProviderActiveJobs(
  providerId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<ProviderJob[]> {
  const { data } = await api.get<ApiResponse<ProviderJob[]>>(
    `/v1/${module}/providers/${providerId}/active-jobs`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getProviderFutureJobs(
  providerId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<ProviderJob[]> {
  const { data } = await api.get<ApiResponse<ProviderJob[]>>(
    `/v1/${module}/providers/${providerId}/future-jobs`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getProviderCandidacies(
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Candidacy[]> {
  const { data } = await api.get<ApiResponse<Candidacy[]>>(
    `/v1/${module}/candidacies`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function applyToVacancy(
  vacancyId: string,
  accessToken: string,
  module: VacancyModule = 'freela-em-casa',
): Promise<Candidacy> {
  const { data } = await api.post<ApiResponse<Candidacy>>(
    `/v1/${module}/candidacies`,
    { vacancyId, vacancyServiceId: vacancyId },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}
