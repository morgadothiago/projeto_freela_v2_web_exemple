'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserCircle2, AlertCircle } from 'lucide-react';

const schema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().min(14, 'Telefone inválido'),
});

type FormData = z.infer<typeof schema>;

function formatPhone(v: string) {
  const n = v.replace(/\D/g, '').slice(0, 11);
  if (n.length <= 10) return n.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  return n.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
}

export function BusinessResponsibleForm() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = (data: FormData) => {
    sessionStorage.setItem('business_responsible', JSON.stringify(data));
    router.push('/onboarding/contractor/business/endereco');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full max-w-md space-y-6">
      <div className="bg-orange-50 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center">
            <UserCircle2 size={20} className="text-orange-500" />
          </div>
          <p className="font-semibold text-gray-800 text-sm">Responsável pela Operação</p>
        </div>

        {/* Nome */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Nome e Sobrenome <span className="text-red-500">*</span>
          </label>
          <input
            {...register('name')}
            placeholder="Digite o nome do responsável"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.name && <FieldError message={errors.name.message!} />}
        </div>

        {/* E-mail */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            E-mail <span className="text-red-500">*</span>
          </label>
          <input
            {...register('email')}
            type="email"
            placeholder="email@empresa.com"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.email && <FieldError message={errors.email.message!} />}
        </div>

        {/* Telefone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            DDD + Telefone <span className="text-red-500">*</span>
          </label>
          <input
            {...register('phone')}
            placeholder="(11) 99999-9999"
            inputMode="numeric"
            onChange={(e) => setValue('phone', formatPhone(e.target.value))}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-colors text-sm"
          />
          {errors.phone && <FieldError message={errors.phone.message!} />}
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
