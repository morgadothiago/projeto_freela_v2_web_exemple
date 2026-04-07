'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { loginSchema, type LoginFormData } from '@/lib/validations/login.schema';
import { login } from '@/features/auth/services/auth.service';

interface LoginFormProps {
  redirect?: string;
}

export function LoginForm({ redirect = '/' }: LoginFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Chama a API diretamente para ter erro visível
      const session = await login({ email: data.email, password: data.password });

      // 2. Extrai contractorId e profileType da resposta da API (context)
      let contractorId = '';
      let profileType = '';

      if (session.context?.profilesByModule) {
        // Pega o primeiro módulo disponível
        const firstModule = Object.keys(session.context.profilesByModule)[0];
        if (firstModule) {
          const profile = session.context.profilesByModule[firstModule];
          contractorId = profile?.contractorId ?? '';
          
          // Determina o profileType baseado no módulo
          if (firstModule === 'freela-em-casa') {
            profileType = 'residential';
          } else if (firstModule === 'bars-restaurants') {
            profileType = 'business';
          }
        }
      }

      // 3. Passa os tokens para o NextAuth criar a sessão (cookie)
      const result = await signIn('credentials', {
        accessToken:  session.accessToken,
        refreshToken: session.refreshToken,
        userId:       session.user.id,
        userEmail:    session.user.email,
        userType:     session.user.userType ?? '',
        onboarding:   JSON.stringify(session.onboarding),
        contractorId,
        profileType,
        redirect:     false,
      });

      if (result?.error) {
        setError('Erro ao criar sessão. Tente novamente.');
        return;
      }

      const destination = redirect && redirect !== '/' ? redirect : '/dashboard';
      router.push(destination);
    } catch (err) {
      const code = (err as { code?: string }).code;

      if (code === 'EMAIL_NOT_CONFIRMED') {
        router.push(`/confirm-email?email=${encodeURIComponent(data.email)}`);
        return;
      }

      setError(
        err instanceof Error ? err.message : 'Erro ao fazer login. Tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5">
      {error && (
        <div className="flex items-center gap-2.5 p-3.5 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl">
          <AlertCircle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
          E-mail <span className="text-red-500">*</span>
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          {...register('email')}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
          placeholder="seu@email.com"
        />
        {errors.email && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={13} />
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
          Senha <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            {...register('password')}
            className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
            placeholder="Sua senha"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {errors.password && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={13} />
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="text-right">
        <a href="/forgot-password" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
          Esqueci minha senha
        </a>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-orange-500 text-white py-3.5 px-4 rounded-xl font-semibold hover:bg-orange-600 active:scale-[0.98] focus:ring-4 focus:ring-orange-200 transition-all shadow-md shadow-orange-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Entrando...
          </>
        ) : (
          'Entrar'
        )}
      </button>

      <p className="text-center text-sm text-gray-600">
        Não tem uma conta?{' '}
        <a href="/register" className="font-semibold text-orange-500 hover:text-orange-600 transition-colors">
          Cadastre-se grátis
        </a>
      </p>
    </form>
  );
}
