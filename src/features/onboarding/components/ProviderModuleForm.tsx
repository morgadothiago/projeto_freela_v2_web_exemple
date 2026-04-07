'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Home, ArrowRight } from 'lucide-react';
import type { ProviderModule } from '@/features/onboarding/services/provider.service';

const options: {
  module: ProviderModule;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  services: string[];
  color: string;
  border: string;
  bg: string;
}[] = [
  {
    module: 'bars-restaurants',
    icon: <Building2 size={22} className="text-blue-600" />,
    title: 'Freela Empresa',
    subtitle: 'Bares, restaurantes e eventos',
    services: ['Garçom', 'Barman', 'Cozinheiro', 'DJ', 'Segurança', 'Churrasqueiro', 'Hostess', 'e mais...'],
    color: 'text-blue-700',
    border: 'border-blue-400',
    bg: 'bg-blue-50/50',
  },
  {
    module: 'freela-em-casa',
    icon: <Home size={22} className="text-orange-500" />,
    title: 'Freela em Casa',
    subtitle: 'Serviços residenciais e domésticos',
    services: ['Faxina', 'Babá', 'Chef', 'Jardineiro', 'Eletricista', 'Encanador', 'e mais...'],
    color: 'text-orange-600',
    border: 'border-orange-400',
    bg: 'bg-orange-50/50',
  },
];

export function ProviderModuleForm() {
  const router = useRouter();
  const [selected, setSelected] = useState<ProviderModule | null>(null);

  const handleConfirm = () => {
    if (!selected) return;
    sessionStorage.setItem('provider_module', selected);
    router.push('/onboarding/provider/complete');
  };

  return (
    <div className="space-y-4">
      {options.map((opt) => {
        const isSelected = selected === opt.module;
        return (
          <button
            key={opt.module}
            type="button"
            onClick={() => setSelected(opt.module)}
            className={`w-full text-left p-5 rounded-2xl border-2 transition-all ${
              isSelected ? `${opt.border} ${opt.bg} shadow-sm` : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                {opt.icon}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{opt.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{opt.subtitle}</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                isSelected ? opt.border : 'border-gray-300'
              }`}>
                {isSelected && <div className={`w-2.5 h-2.5 rounded-full ${opt.module === 'bars-restaurants' ? 'bg-blue-500' : 'bg-orange-500'}`} />}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {opt.services.map((s) => (
                <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                  {s}
                </span>
              ))}
            </div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={handleConfirm}
        disabled={!selected}
        className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 mt-2 ${
          selected
            ? 'bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 focus:ring-4 focus:ring-orange-200'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        Continuar
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
