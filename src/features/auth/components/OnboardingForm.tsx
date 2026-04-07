'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, UserCheck, ArrowRight } from 'lucide-react';

type UserType = 'contractor' | 'provider';

const options: {
  type: UserType;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
}[] = [
  {
    type: 'contractor',
    icon: <Building2 size={22} className="text-gray-500" />,
    title: 'Contratante',
    subtitle: 'Sou empresa ou estabelecimento',
    description:
      'Publique vagas, encontre profissionais qualificados e gerencie seus serviços de forma simples.',
    features: ['Publicar vagas de serviço', 'Gerenciar candidaturas', 'Avaliar profissionais'],
  },
  {
    type: 'provider',
    icon: <UserCheck size={22} className="text-gray-500" />,
    title: 'Profissional',
    subtitle: 'Sou prestador de serviços',
    description:
      'Encontre oportunidades, candidate-se a vagas e construa sua reputação na plataforma.',
    features: ['Buscar vagas disponíveis', 'Candidatar-se a serviços', 'Receber avaliações'],
  },
];

export function OnboardingForm() {
  const router = useRouter();
  const [selected, setSelected] = useState<UserType | null>(null);

  const handleConfirm = () => {
    if (!selected) return;
    if (selected === 'contractor') {
      router.push('/onboarding/contractor');
    } else {
      router.push('/onboarding/provider');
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
                ? 'border-orange-400 bg-orange-50/50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            {/* Header do card */}
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                {opt.icon}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{opt.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{opt.subtitle}</p>
              </div>
              {/* Radio indicator */}
              <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                isSelected ? 'border-orange-500' : 'border-gray-300'
              }`}>
                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />}
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-3 leading-relaxed">{opt.description}</p>

            <ul className="space-y-1.5">
              {opt.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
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
        Confirmar
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
