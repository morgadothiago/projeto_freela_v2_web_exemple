'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, AlertCircle } from 'lucide-react';

const schema = z.object({
  cnpj: z.string().min(18, 'CNPJ inválido'),
  companyName: z.string().min(2, 'Nome obrigatório'),
});

type FormData = z.infer<typeof schema>;

function formatCnpj(v: string) {
  const n = v.replace(/\D/g, '').slice(0, 14);
  return n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2})/, '$1.$2.$3/$4-$5');
}

export function BusinessCompanyForm() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = (data: FormData) => {
    sessionStorage.setItem('business_company', JSON.stringify(data));
    router.push('/onboarding/contractor/business/responsavel');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md space-y-6">
      <div className="bg-orange-50 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center">
            <Building2 size={20} className="text-orange-500" />
          </div>
          <p className="font-semibold text-gray-800 text-sm">Informações da Empresa</p>
        </div>

        {/* CNPJ */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            CNPJ <span className="text-red-500">*</span>
          </label>
          <input
            {...register('cnpj')}
            placeholder="00.000.000/0000-00"
            inputMode="numeric"
            onChange={(e) => setValue('cnpj', formatCnpj(e.target.value))}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.cnpj && <FieldError message={errors.cnpj.message!} />}
        </div>

        {/* Nome Fantasia / Razão Social */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Nome Fantasia / Razão Social <span className="text-red-500">*</span>
          </label>
          <input
            {...register('companyName')}
            placeholder="Nome da sua empresa"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.companyName && <FieldError message={errors.companyName.message!} />}
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 focus:ring-4 focus:ring-orange-200"
      >
        Continuar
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
