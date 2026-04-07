import axios, { AxiosError } from 'axios';

// Envelope de resposta da API: { data: <payload> }
export interface ApiResponse<T> {
  data: T;
}

// Envelope de erro da API: { error: { code, message } }
interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

// Erro customizado que preserva o code da API
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Request: injeta token quando disponível (client-side)
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response: normaliza erros preservando o code do envelope { error: { code, message } }
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status ?? 0;
    const apiError = error.response?.data?.error;

    const code = apiError?.code ?? 'UNKNOWN_ERROR';
    const message = apiError?.message ?? error.message ?? 'Erro inesperado. Tente novamente.';

    if (status === 401 && code !== 'EMAIL_NOT_CONFIRMED') {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
      }
    }

    // PROFILE_ONBOARDING_REQUIRED = 403 Forbidden - redireciona para onboarding
    if (status === 403 && code === 'PROFILE_ONBOARDING_REQUIRED') {
      if (typeof window !== 'undefined') {
        // Determina qual onboarding baseado no localStorage
        const path = window.location.pathname;
        const pref = localStorage.getItem('freela_provider_ref');
        
        // Se tem referência de provider, vai para onboarding de provider
        if (pref || path.includes('/vagas/')) {
          window.location.href = '/onboarding/provider';
        } else {
          window.location.href = '/onboarding';
        }
      }
    }

    return Promise.reject(new ApiError(message, code, status));
  }
);

export default api;
