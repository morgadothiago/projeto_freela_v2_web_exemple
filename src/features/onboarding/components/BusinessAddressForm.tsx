'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import {
  createContractorProfile,
  fetchAddressByCep,
} from '@/features/onboarding/services/contractor.service';

const schema = z.object({
  cep: z.string().min(9, 'CEP inválido'),
  logradouro: z.string().min(1, 'Logradouro obrigatório'),
  numero: z.string().min(1, 'Número obrigatório'),
  complemento: z.string().optional(),
  bairro: z.string().min(1, 'Bairro obrigatório'),
  cidade: z.string().min(1, 'Cidade obrigatória'),
  uf: z.string().min(2, 'Estado obrigatório'),
});

type FormData = z.infer<typeof schema>;

function formatCep(v: string) {
  const n = v.replace(/\D/g, '').slice(0, 8);
  return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n;
}

export function BusinessAddressForm() {
  const router = useRouter();
  const { data: session, update } = useSession();

  const [isFetchingCep, setIsFetchingCep] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  // Auto-fill via ViaCEP
  const cepValue = watch('cep');
  useEffect(() => {
    const cleaned = (cepValue ?? '').replace(/\D/g, '');
    if (cleaned.length !== 8) return;

    const lookup = async () => {
      setIsFetchingCep(true);
      setCepError(null);
      const address = await fetchAddressByCep(cleaned);
      setIsFetchingCep(false);

      if (!address) {
        setCepError('CEP não encontrado. Verifique e tente novamente.');
        return;
      }

      setValue('logradouro', address.logradouro, { shouldValidate: true });
      setValue('bairro', address.bairro, { shouldValidate: true });
      setValue('cidade', address.localidade, { shouldValidate: true });
      setValue('uf', address.uf, { shouldValidate: true });
      if (address.complemento) setValue('complemento', address.complemento);
    };

    lookup();
  }, [cepValue, setValue]);

  const onSubmit = async (data: FormData) => {
    const token = session?.accessToken;
    if (!token) {
      setFeedback({ type: 'error', message: 'Sessão expirada. Faça login novamente.' });
      setTimeout(() => router.push('/login?redirect=/onboarding/contractor/business'), 1500);
      return;
    }

    // Recupera dados das etapas anteriores
    let company: { cnpj: string; companyName: string } | null = null;
    let responsible: { name: string; email: string; phone: string } | null = null;
    try {
      const c = sessionStorage.getItem('business_company');
      const r = sessionStorage.getItem('business_responsible');
      if (c) company = JSON.parse(c);
      if (r) responsible = JSON.parse(r);
    } catch {
      // ignore parse errors
    }

    if (!company || !responsible) {
      setFeedback({ type: 'error', message: 'Dados incompletos. Volte ao início.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const address = `${data.logradouro}, ${data.numero}${data.complemento ? ` - ${data.complemento}` : ''} - ${data.bairro}, ${data.cidade}/${data.uf} - CEP ${data.cep}`;

      const contractorProfile = await createContractorProfile(
        {
          name: company.companyName,
          document: company.cnpj.replace(/\D/g, ''),
          address,
        },
        token,
      );

      // Salva referência persistente para restaurar após logout
      localStorage.setItem('freela_contractor_ref', JSON.stringify({
        userId: session?.user?.id,
        contractorId: contractorProfile.id,
        profileType: 'business',
      }));

      localStorage.setItem('contractor_profile', JSON.stringify({
        ...contractorProfile,
        name: company.companyName,
        document: company.cnpj.replace(/\D/g, ''),
        _display: {
          logradouro: data.logradouro,
          numero: data.numero,
          complemento: data.complemento ?? '',
          bairro: data.bairro,
          cidade: data.cidade,
          uf: data.uf,
          cep: data.cep,
          phone: responsible.phone,
          profileType: 'business',
          responsibleName: responsible.name,
          responsibleEmail: responsible.email,
          companyName: company.companyName,
        },
      }));

      // Atualiza a sessão NextAuth com userType, onboarding e contractorId
      await update({
        userType: 'contractor',
        onboarding: { isPending: false, nextStep: null },
        contractorId: contractorProfile.id,
        profileType: 'business',
      });

      // Limpa dados temporários
      sessionStorage.removeItem('business_company');
      sessionStorage.removeItem('business_responsible');
      sessionStorage.removeItem('contractor_profile_type');

      setFeedback({ type: 'success', message: 'Empresa cadastrada com sucesso!' });
      setTimeout(() => router.push('/dashboard'), 1500);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao salvar. Tente novamente.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md space-y-6">
      {feedback && (
        <div className={`flex items-center gap-2.5 p-3.5 text-sm rounded-xl border ${
          feedback.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {feedback.type === 'success'
            ? <CheckCircle size={16} className="flex-shrink-0" />
            : <AlertCircle size={16} className="flex-shrink-0" />}
          {feedback.message}
        </div>
      )}

      <div className="bg-orange-50 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center">
            <MapPin size={20} className="text-orange-500" />
          </div>
          <p className="font-semibold text-gray-800 text-sm">Localização</p>
        </div>

        {/* CEP */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            CEP <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              {...register('cep')}
              placeholder="00000-000"
              inputMode="numeric"
              maxLength={9}
              onChange={(e) => setValue('cep', formatCep(e.target.value), { shouldValidate: true })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm pr-10"
            />
            {isFetchingCep && (
              <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
            )}
          </div>
          {cepError && <FieldError message={cepError} />}
          {errors.cep && <FieldError message={errors.cep.message!} />}
        </div>

        {/* Logradouro */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Logradouro <span className="text-red-500">*</span>
          </label>
          <input
            {...register('logradouro')}
            placeholder="Rua, Av..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.logradouro && <FieldError message={errors.logradouro.message!} />}
        </div>

        {/* Número + Complemento */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Número <span className="text-red-500">*</span>
            </label>
            <input
              {...register('numero')}
              placeholder="123"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
            />
            {errors.numero && <FieldError message={errors.numero.message!} />}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Complemento</label>
            <input
              {...register('complemento')}
              placeholder="Apto, sala..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
            />
          </div>
        </div>

        {/* Bairro */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Bairro <span className="text-red-500">*</span>
          </label>
          <input
            {...register('bairro')}
            placeholder="Bairro"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.bairro && <FieldError message={errors.bairro.message!} />}
        </div>

        {/* Cidade + UF */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Cidade <span className="text-red-500">*</span>
            </label>
            <input
              {...register('cidade')}
              placeholder="Cidade"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
            />
            {errors.cidade && <FieldError message={errors.cidade.message!} />}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              UF <span className="text-red-500">*</span>
            </label>
            <input
              {...register('uf')}
              placeholder="SP"
              maxLength={2}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm uppercase"
            />
            {errors.uf && <FieldError message={errors.uf.message!} />}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 focus:ring-4 focus:ring-orange-200 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Salvando...
          </>
        ) : (
          'Concluir cadastro'
        )}
      </button>
    </form>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
      <AlertCircle size={12} />
      {message}
    </p>
  );
}
