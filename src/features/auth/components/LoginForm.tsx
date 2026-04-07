'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { signIn } from 'next-auth/react';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import { loginSchema, type LoginFormData } from '@/lib/validations/login.schema';
import { login } from '@/features/auth/services/auth.service';
import { Button, Input, PasswordInput, Alert, Label } from '@/components/ui';

interface LoginFormProps {
  redirect?: string;
}

export function LoginForm({ redirect = '/' }: LoginFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
        const firstModule = Object.keys(session.context.profilesByModule)[0];
        if (firstModule) {
          const profile = session.context.profilesByModule[firstModule];
          contractorId = profile?.contractorId ?? '';
          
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
        <Alert variant="destructive">
          <AlertCircle className="h-5 w-5" />
          {error}
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">
          E-mail <span className="text-red-500">*</span>
        </Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          {...register('email')}
          icon={<Mail size={18} />}
          placeholder="seu@email.com"
          error={errors.email?.message}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">
          Senha <span className="text-red-500">*</span>
        </Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          {...register('password')}
          placeholder="Sua senha"
          error={errors.password?.message}
        />
      </div>

      <div className="text-right">
        <a href="/forgot-password" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
          Esqueci minha senha
        </a>
      </div>

      <Button type="submit" loading={isLoading} className="w-full">
        {isLoading ? 'Entrando...' : 'Entrar'}
      </Button>

      <p className="text-center text-sm text-gray-600">
        Não tem uma conta?{' '}
        <a href="/register" className="font-semibold text-yellow-500 hover:text-yellow-600 transition-colors">
          Cadastre-se grátis
        </a>
      </p>
    </form>
  );
}