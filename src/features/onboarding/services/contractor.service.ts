import api, { ApiResponse } from '@/lib/api/axios';

export interface ContractorProfile {
  id: string;
  userId: string;
  name: string;
  document: string;
  address: string;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
  phone?: string | null;
  cityId: string | null;
  avatarUrl: string | null;
}

export interface CreateContractorPayload {
  name?: string;
  document?: string;
  address?: string;
  cityId?: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
}

export interface ViaCepResponse {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

export async function createContractorProfile(
  payload: CreateContractorPayload,
  accessToken: string,
): Promise<ContractorProfile> {
  const { data } = await api.post<ApiResponse<ContractorProfile>>(
    '/v1/freela-em-casa/contractors',
    payload,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export interface BusinessContractorProfile {
  id: string;
  userId: string;
  companyName: string | null;
  document: string | null;
  segment: string | null;
  responsibleName?: string | null;
  responsibleEmail?: string | null;
  phone?: string | null;
  address?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
  cityId: string | null;
  avatarUrl: string | null;
}

export async function getContractorById(
  id: string,
  accessToken: string,
): Promise<ContractorProfile> {
  const { data } = await api.get<ApiResponse<ContractorProfile>>(
    `/v1/freela-em-casa/contractors/${id}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function getBusinessContractorById(
  id: string,
  accessToken: string,
): Promise<BusinessContractorProfile> {
  const { data } = await api.get<ApiResponse<BusinessContractorProfile>>(
    `/v1/bars-restaurants/contractors/${id}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  return data.data;
}

export async function fetchCities(accessToken: string): Promise<City[]> {
  try {
    const { data } = await api.get<ApiResponse<City[]>>(
      '/v1/freela-em-casa/contractors/cities',
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    return data.data;
  } catch {
    return [];
  }
}

export async function fetchAddressByCep(cep: string): Promise<ViaCepResponse | null> {
  const cleaned = cep.replace(/\D/g, '');
  if (cleaned.length !== 8) return null;

  try {
    const res = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
    const data: ViaCepResponse = await res.json();
    if (data.erro) return null;
    return data;
  } catch {
    return null;
  }
}
