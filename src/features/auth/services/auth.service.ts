import api, { ApiResponse } from '@/lib/api/axios';

// ─── Register ────────────────────────────────────────────────────────────────

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export async function register(payload: RegisterPayload): Promise<TokenPair> {
  const { data } = await api.post<ApiResponse<TokenPair>>('/v1/users/register', payload);
  return data.data;
}

// ─── Login ───────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UserSession {
  id: string;
  email: string;
  userType: 'provider' | 'contractor' | null;
  emailConfirmed: boolean;
}

export interface ContractorProfileContext {
  contractorId: string;
  role: string;
}

export interface ProfilesByModule {
  [module: string]: ContractorProfileContext;
}

export interface AuthContext {
  modules: string[];
  profilesByModule: ProfilesByModule;
}

export interface AuthSession extends TokenPair {
  user: UserSession;
  onboarding: {
    isPending: boolean;
    nextStep: 'CREATE_PROVIDER_OR_CONTRACTOR_PROFILE' | null;
  };
  context: AuthContext;
}

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const { data } = await api.post<ApiResponse<AuthSession>>('/v1/users/login', payload);
  return data.data;
}

// ─── Refresh Token ────────────────────────────────────────────────────────────

export async function refreshToken(token: string): Promise<AuthSession> {
  const { data } = await api.post<ApiResponse<AuthSession>>('/v1/users/auth/refresh', {
    refreshToken: token,
  });
  return data.data;
}

// ─── Email Confirmation ───────────────────────────────────────────────────────

export interface ConfirmEmailPayload {
  email: string;
  code: string;
}

export async function confirmEmail(payload: ConfirmEmailPayload): Promise<void> {
  await api.post<ApiResponse<{ message: string }>>('/v1/users/confirm-email', payload);
}

export async function resendConfirmationCode(email: string): Promise<void> {
  // A API espera o email como path param sem double-encoding
  // ex: GET /v1/users/generate-email-confirmation-code/joao@example.com
  await api.get(`/v1/users/generate-email-confirmation-code/${email}`);
}
