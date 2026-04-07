'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

interface UseAuthReturn {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null;
  login: () => void;
  logout: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const { data: session, status } = useSession();
  const router = useRouter();

  const isLoading = status === 'loading';
  const isAuthenticated = status === 'authenticated' && !!session;

  const login = useCallback(() => {
    router.push('/login');
  }, [router]);

  const logout = useCallback(async () => {
    if (typeof window !== 'undefined') {
      // Limpa dados de sessão temporários
      // contractor_profile é mantido como cache de endereço para o re-login
      sessionStorage.removeItem('contractor_profile_type');
      sessionStorage.removeItem('business_company');
      sessionStorage.removeItem('business_responsible');
    }
    await signOut({ redirect: true, callbackUrl: '/login' });
  }, []);

  return {
    isAuthenticated,
    isLoading,
    user: session?.user ?? null,
    login,
    logout,
  };
}