'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { User, Mail, Lock, Phone, CheckCircle, Check, ArrowRight, AlertCircle } from 'lucide-react';
import { PasswordInput } from './PasswordInput';
import { register as registerUser, resendConfirmationCode } from '@/features/auth/services/auth.service';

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
  const [password, setPassword] = useState('');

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

      // Envia o código de confirmação conforme GET /v1/users/generate-email-confirmation-code/:email
      try {
        await resendConfirmationCode(data.email);
        console.log('[Freela] Código de confirmação enviado para:', data.email);
      } catch (sendErr) {
        console.error('[Freela] Falha ao enviar código:', sendErr);
        // Segue mesmo assim — o usuário pode reenviar na próxima tela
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

  const renderFeedback = () => {
    if (!feedback.type) return null;

    const icons = {
      success: <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />,
      error: <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
        <AlertCircle size={14} className="text-red-500" />
      </div>,
    };

    const styles = {
      success: 'bg-green-50 border-green-200 text-green-700',
      error: 'bg-red-50 border-red-200 text-red-700',
    };

    return (
      <div className={`flex items-center gap-3 p-4 rounded-xl border ${styles[feedback.type]}`}>
        {icons[feedback.type]}
        <p className="text-sm font-medium">{feedback.message}</p>
      </div>
    );
  };

  const isFormValid = acceptTerms && !isLoading && !errors.name && !errors.email && !errors.phone && !errors.password && !errors.confirmPassword;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-sm space-y-5">
      {/* Feedback */}
      {renderFeedback()}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
          Nome completo <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <User size={20} />
          </div>
          <input
            id="name"
            type="text"
            autoComplete="name"
            {...register('name')}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
            placeholder="Seu nome completo"
          />
        </div>
        {errors.name && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.name.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
          E-mail <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <Mail size={20} />
          </div>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
            placeholder="seu@email.com"
          />
        </div>
        {errors.email && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
          Celular <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <Phone size={20} />
          </div>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            onChange={handlePhoneChange}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
            placeholder="(00) 00000-0000"
            maxLength={15}
          />
        </div>
        {errors.phone && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.phone.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
          Senha <span className="text-red-500">*</span>
        </label>
        <PasswordInput
          value={password}
          onChange={(value) => {
            setPassword(value);
            setValue('password', value);
          }}
          placeholder="Mínimo 8 caracteres"
          error={errors.password?.message}
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
          Confirmar senha <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <Lock size={20} />
          </div>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors bg-gray-50"
            placeholder="Repita sua senha"
          />
        </div>
        {errors.confirmPassword && (
          <p className="mt-1.5 text-sm text-red-500 flex items-center gap-1">
            <AlertCircle size={14} />
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {/* Checkbox Termos */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => {
            setAcceptTerms(!acceptTerms);
            setValue('acceptTerms', !acceptTerms);
          }}
          className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
            acceptTerms ? 'bg-orange-500 border-orange-500' : 'border-gray-300 bg-white'
          }`}
        >
          {acceptTerms && <Check size={12} className="text-white" />}
        </button>
        <label className="text-sm text-gray-600 cursor-pointer" onClick={() => {
          setAcceptTerms(!acceptTerms);
          setValue('acceptTerms', !acceptTerms);
        }}>
          Li e aceito os <span className="text-orange-500 underline">Termos de Uso</span> e a <span className="text-orange-500 underline">Política de Privacidade</span>
        </label>
      </div>
      {errors.acceptTerms && (
        <p className="text-sm text-red-500 flex items-center gap-1">
          <AlertCircle size={14} />
          {errors.acceptTerms.message}
        </p>
      )}

      <button
        type="submit"
        disabled={!isFormValid}
        className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
          isFormValid
            ? 'bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] focus:ring-4 focus:ring-orange-200 shadow-md shadow-orange-200'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Criando conta...
          </>
        ) : (
          <>
            Criar conta
            <ArrowRight size={18} />
          </>
        )}
      </button>

      <p className="text-center text-sm text-gray-600">
        Já tem uma conta?{' '}
        <Link href="/login" className="font-semibold text-orange-500 hover:text-orange-600 transition-colors">
          Fazer login
        </Link>
      </p>
    </form>
  );
}