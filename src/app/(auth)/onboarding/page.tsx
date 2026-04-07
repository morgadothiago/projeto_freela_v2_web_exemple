'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { OnboardingForm } from '@/features/auth/components/OnboardingForm';

function OnboardingContent() {

  return (
    <div className="w-full max-w-md">
      {/* Logo desktop */}
      <div className="hidden lg:block mb-8">
        <Image src="/logo-freela-new.png" alt="FreeLa" width={110} height={36} className="h-auto" />
      </div>

      {/* Título */}
      <div className="mb-7">
        <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-1.5">
          Como você vai usar?
        </h2>
        <p className="text-gray-400 text-sm">
          Escolha seu tipo de conta. Você pode alterar depois.
        </p>
      </div>

      <OnboardingForm />
    </div>
  );
}

export default function OnboardingPage() {

  return (
    <div className="min-h-screen flex flex-col lg:flex-row-reverse">
      {/* Lado Direito (visual) — laranja */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/10 rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="relative text-center max-w-xs">
          <h2 className="text-4xl font-bold text-white mb-4">
            Bem-vindo!
          </h2>
          <p className="text-white/80 text-base leading-relaxed">
            Escolha como deseja usar a plataforma. Você poderá explorar oportunidades ou encontrar profissionais.
          </p>
        </div>
      </div>

      {/* Lado Esquerdo — formulário */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col min-h-screen">
        {/* Header mobile */}
        <div className="lg:hidden flex items-center justify-between px-5 pt-5 pb-2">
          <Link
            href="/confirm-email"
            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
          <Image src="/logo-freela-new.png" alt="FreeLa" width={90} height={30} className="h-auto" />
          <div className="w-9" />
        </div>

        {/* Conteúdo centralizado */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          {/* Botão voltar desktop */}
          <div className="hidden lg:flex w-full max-w-md mb-4">
            <Link
              href="/confirm-email"
              className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft size={18} />
            </Link>
          </div>

          <Suspense fallback={
            <div className="w-full max-w-md space-y-4 animate-pulse">
              <div className="h-8 bg-gray-100 rounded-xl w-2/3" />
              <div className="h-4 bg-gray-100 rounded-xl w-1/2" />
              <div className="h-44 bg-gray-100 rounded-2xl" />
              <div className="h-44 bg-gray-100 rounded-2xl" />
              <div className="h-12 bg-gray-100 rounded-xl" />
            </div>
          }>
            <OnboardingContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
