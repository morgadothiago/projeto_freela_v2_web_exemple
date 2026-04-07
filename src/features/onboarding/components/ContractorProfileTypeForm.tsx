'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, Building2, ArrowLeft, Check } from 'lucide-react';

type ProfileType = 'residential' | 'business';

const options: {
  type: ProfileType;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
}[] = [
  {
    type: 'residential',
    icon: <Home size={20} className="text-orange-500" />,
    iconBg: 'bg-orange-100',
    title: 'Residencial',
    subtitle: 'Para sua casa ou propriedade',
    description:
      'Contrate profissionais para serviços domésticos, reformas e manutenção do seu lar.',
    features: ['Serviços domésticos', 'Reformas e reparos', 'Manutenção do lar'],
  },
  {
    type: 'business',
    icon: <Building2 size={20} className="text-gray-500" />,
    iconBg: 'bg-gray-100',
    title: 'Empresarial',
    subtitle: 'Para sua empresa ou negócio',
    description:
      'Contrate equipes qualificadas para sua empresa, comércio ou estabelecimento comercial.',
    features: ['Serviços comerciais', 'Contratação de equipes', 'Manutenção empresarial'],
  },
];

export function ContractorProfileTypeForm() {
  const router = useRouter();
  const [selected, setSelected] = useState<ProfileType>('residential');

  const handleNext = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('contractor_profile_type', selected);
    }
    if (selected === 'business') {
      router.push('/onboarding/contractor/business');
    } else {
      router.push('/onboarding/contractor/complete');
    }
  };

  return (
    <div className="w-full max-w-md space-y-4">
      {options.map((opt) => {
        const isSelected = selected === opt.type;
        return (
          <button
            key={opt.type}
            type="button"
            onClick={() => setSelected(opt.type)}
            className={`w-full text-left p-5 rounded-2xl border-2 transition-all ${
              isSelected
                ? 'border-orange-400 bg-orange-50/60 shadow-sm'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className={`w-10 h-10 rounded-xl ${isSelected ? 'bg-orange-100' : opt.iconBg} flex items-center justify-center flex-shrink-0`}>
                {opt.type === 'residential'
                  ? <Home size={20} className={isSelected ? 'text-orange-500' : 'text-gray-500'} />
                  : <Building2 size={20} className={isSelected ? 'text-orange-500' : 'text-gray-500'} />
                }
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{opt.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{opt.subtitle}</p>
              </div>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                isSelected ? 'bg-orange-500' : 'border-2 border-gray-300'
              }`}>
                {isSelected && <Check size={13} className="text-white" strokeWidth={3} />}
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-3 leading-relaxed">{opt.description}</p>

            <ul className="space-y-1.5">
              {opt.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-500">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isSelected ? 'bg-orange-400' : 'bg-gray-300'}`} />
                  {f}
                </li>
              ))}
            </ul>
          </button>
        );
      })}

      <button
        type="button"
        onClick={handleNext}
        className="w-full py-3.5 px-4 rounded-xl font-semibold bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 focus:ring-4 focus:ring-orange-200 transition-all flex items-center justify-center gap-2 mt-2"
      >
        Continuar
      </button>
    </div>
  );
}
