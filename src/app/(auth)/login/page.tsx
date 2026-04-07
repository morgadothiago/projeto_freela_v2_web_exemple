'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { LoginForm } from '@/features/auth/components/LoginForm';

function LoginFormWrapper() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  return <LoginForm redirect={redirect} />;
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex">
      {/* Lado Esquerdo - Painel Amarelo/Dourado com design mais minimalista */}
      <div className="hidden lg:flex lg:w-[45%] bg-gradient-to-br from-yellow-400 via-yellow-450 to-amber-500 relative overflow-hidden">
        {/* Elementos decorativos minimalistas */}
        <div className="absolute top-20 left-20 w-32 h-32 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-20 w-48 h-48 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
        
        {/* Conteúdo centralizado */}
        <div className="relative z-10 flex flex-col justify-center px-16 py-12 w-full">
          {/* Logo no painel */}
          <div className="mb-16">
            <Image 
              src="/logo-freela-new.png" 
              alt="FreeLa" 
              width={140} 
              height={46}
              className="h-auto brightness-0 invert"
            />
          </div>

          {/* Título principal */}
          <h1 className="text-5xl font-bold text-white mb-6 leading-tight">
            Bom te ver<br/>de volta
          </h1>
          
          <p className="text-white/85 text-lg leading-relaxed mb-12 max-w-sm">
            Suas oportunidades e conexões estão te esperando.
          </p>

          {/* Badge de benefícios */}
          <div className="flex items-center gap-2 text-white/90 text-sm">
            <Sparkles className="w-4 h-4" />
            <span>100% gratuito para profissionais</span>
          </div>
        </div>

        {/* Shape decorativa na base */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/10 to-transparent" />
      </div>

      {/* Lado Direito - Formulário clean */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-gray-50">
        {/* Container do formulário */}
        <div className="w-full max-w-md">
          {/* Mobile - Botão Voltar */}
          <Link 
            href="/" 
            className="lg:hidden flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-8 transition-colors"
          >
            <ArrowLeft size={18} />
            <span className="text-sm">Voltar</span>
          </Link>

          {/* Logo - mobile only */}
          <div className="lg:hidden flex justify-center mb-8">
            <Image 
              src="/logo-freela-new.png" 
              alt="FreeLa" 
              width={100} 
              height={33}
              className="h-auto"
            />
          </div>

          {/* Título */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Bem-vindo de volta
            </h2>
            <p className="text-gray-500">
              Entre na sua conta para continuar
            </p>
          </div>

          {/* Formulário */}
          <Suspense fallback={
            <div className="w-full space-y-5 animate-pulse">
              <div className="h-14 bg-gray-200 rounded-xl"></div>
              <div className="h-14 bg-gray-200 rounded-xl"></div>
              <div className="h-14 bg-gray-200 rounded-xl"></div>
            </div>
          }>
            <LoginFormWrapper />
          </Suspense>
        </div>
      </div>
    </div>
  );
}