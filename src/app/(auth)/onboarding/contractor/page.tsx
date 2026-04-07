import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { StepIndicator } from '@/features/onboarding/components/StepIndicator';
import { ContractorProfileTypeForm } from '@/features/onboarding/components/ContractorProfileTypeForm';

export default function ContractorProfileTypePage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Esquerda — formulário */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col min-h-screen">
        {/* Header mobile */}
        <div className="lg:hidden flex items-center justify-between px-5 pt-5 pb-2">
          <Link href="/onboarding" className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <Image src="/logo-freela-new.png" alt="FreeLa" width={90} height={30} className="h-auto" />
          <div className="w-9" />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          <div className="w-full max-w-md">
            {/* Logo desktop */}
            <div className="hidden lg:block mb-6">
              <Image src="/logo-freela-new.png" alt="FreeLa" width={110} height={36} className="h-auto" />
            </div>

            <StepIndicator total={2} current={1} />

            <Link href="/onboarding" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors mb-5">
              <ArrowLeft size={15} />
              Voltar
            </Link>

            <div className="mb-7">
              <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-1.5">
                Qual é o seu perfil?
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Escolha o modelo que melhor descreve como você vai contratar.
              </p>
            </div>

            <ContractorProfileTypeForm />
          </div>
        </div>
      </div>

      {/* Direita — painel laranja */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/10 rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none" />
        <div className="relative text-center max-w-xs">
          <h2 className="text-4xl font-bold text-white mb-4">Qual é o seu perfil?</h2>
          <p className="text-white/80 text-base leading-relaxed">
            Nos diga mais sobre como você pretende contratar para personalizarmos sua experiência.
          </p>
        </div>
      </div>
    </div>
  );
}
