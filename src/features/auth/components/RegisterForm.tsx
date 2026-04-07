'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { User, Mail, Lock, Phone, ArrowRight, AlertCircle, Check } from 'lucide-react';
import { register as registerUser, resendConfirmationCode } from '@/features/auth/services/auth.service';
import { Button, Input, PasswordInput, Alert, Label, Checkbox } from '@/components/ui';

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(10, 'Celular inválido'),
  password: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres'),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine(val => val === true, {
    message: 'Você deve aceitar os termos',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
});

type RegisterFormData = z.infer<typeof registerSchema>;

type FeedbackState = {
  type: 'success' | 'error' | null;
  message: string | null;
};

export function RegisterForm() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<FeedbackState>({ type: null, message: null });
  const [isLoading, setIsLoading] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      acceptTerms: false,
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    setFeedback({ type: null, message: null });

    try {
      await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        phoneNumber: data.phone.replace(/\D/g, ''),
      });

      try {
        await resendConfirmationCode(data.email);
        console.log('[Freela] Código de confirmação enviado para:', data.email);
      } catch (sendErr) {
        console.error('[Freela] Falha ao enviar código:', sendErr);
      }

      router.push(`/confirm-email?email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao criar conta. Tente novamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 2) return `(${numbers}`;
    if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setValue('phone', formatted);
  };

  const isFormValid = acceptTerms && !errors.name && !errors.email && !errors.phone && !errors.password && !errors.confirmPassword;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5">
      {feedback.type === 'error' && (
        <Alert variant="destructive">
          <AlertCircle className="h-5 w-5" />
          {feedback.message}
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">
          Nome completo <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          {...register('name')}
          icon={<User size={18} />}
          placeholder="Seu nome completo"
          error={errors.name?.message}
        />
      </div>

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
        <Label htmlFor="phone">
          Celular <span className="text-red-500">*</span>
        </Label>
        <Input
          id="phone"
          type="tel"
          autoComplete="tel"
          onChange={handlePhoneChange}
          icon={<Phone size={18} />}
          placeholder="(00) 00000-0000"
          error={errors.phone?.message}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">
          Senha <span className="text-red-500">*</span>
        </Label>
        <PasswordInput
          id="password"
          {...register('password')}
          placeholder="Mínimo 8 caracteres"
          error={errors.password?.message}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">
          Confirmar senha <span className="text-red-500">*</span>
        </Label>
        <PasswordInput
          id="confirmPassword"
          {...register('confirmPassword')}
          placeholder="Repita sua senha"
          error={errors.confirmPassword?.message}
        />
      </div>

      <Checkbox
        checked={acceptTerms}
        onCheckedChange={(checked: boolean) => {
          setAcceptTerms(checked);
          setValue('acceptTerms', checked);
        }}
        label={
          <>
            Li e aceito os <span className="text-orange-500 underline">Termos de Uso</span> e a{' '}
            <span className="text-orange-500 underline">Política de Privacidade</span>
          </>
        }
        error={errors.acceptTerms?.message}
      />

      <Button type="submit" loading={isLoading} disabled={!isFormValid} className="w-full">
        {isLoading ? 'Criando conta...' : (
          <>
            Criar conta
            <ArrowRight size={18} />
          </>
        )}
      </Button>

      <p className="text-center text-sm text-gray-600">
        Já tem uma conta?{' '}
        <Link href="/login" className="font-semibold text-orange-500 hover:text-orange-600 transition-colors">
          Fazer login
        </Link>
      </p>
    </form>
  );
}