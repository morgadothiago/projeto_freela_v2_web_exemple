'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Check } from 'lucide-react';
import { LoginForm } from '@/features/auth/components/LoginForm';

const benefits = [
  'Cadastro rápido e 100% gratuito',
  'Avaliações e histórico dos profissionais',
  'Profissionais próximos de você',
  'Trabalhe ou contrate quando precisar',
  'Contratação sem burocracia',
  'Suporte dedicado sempre que precisar',
];

function LoginFormWrapper() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  return <LoginForm redirect={redirect} />;
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Lado Esquerdo - Painel Informativo */}
      <div className="hidden lg:flex w-1/2 bg-orange-500 relative overflow-hidden p-12 flex-col justify-between">
        {/* Botão Voltar */}
        <Link 
          href="/" 
          className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors self-start"
        >
          <ArrowLeft size={20} />
        </Link>

        {/* Conteúdo Central */}
        <div className="flex-1 flex flex-col justify-center">
          <span className="text-white/80 text-sm font-medium tracking-wider uppercase mb-4">
            Plataforma de serviços
          </span>
          
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            Bom te ver de volta
          </h1>
          
          <p className="text-white/90 text-lg leading-relaxed mb-8 max-w-md">
            Suas oportunidades e conexões estão te esperando. Entre e continue de onde parou.
          </p>

          {/* Lista de Benefícios */}
          <ul className="space-y-3">
            {benefits.map((benefit, index) => (
              <li key={index} className="flex items-center gap-3 text-white">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <Check size={12} className="text-white" />
                </div>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Rodapé - Botão N */}
        <div className="self-start">
          <Link 
            href="/" 
            className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
          >
            <span className="font-semibold">N</span>
          </Link>
        </div>

        {/* Formas geométricas decorativas */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-orange-600 rounded-full -translate-x-1/2 -translate-y-1/4 opacity-50"></div>
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-orange-600 rounded-full translate-x-1/4 translate-y-1/4 opacity-50"></div>
      </div>

      {/* Lado Direito - Formulário de Login */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col p-6 lg:p-12 relative min-h-screen">
        {/* Mobile - Botão Voltar */}
        <Link 
          href="/" 
          className="lg:hidden w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors mb-6 self-start"
        >
          <ArrowLeft size={20} />
        </Link>

        {/* Mobile - Tag PLATAFORMA */}
        <div className="lg:hidden mb-4">
          <span className="inline-block px-3 py-1 bg-yellow-50 text-orange-600 text-xs font-medium tracking-wider uppercase rounded-full">
            Plataforma de serviços
          </span>
        </div>

        {/* Logo */}
        <div className="flex justify-center lg:justify-start mb-6 lg:mb-4">
          <Image 
            src="/logo-freela-new.png" 
            alt="FreeLa" 
            width={120} 
            height={40}
            className="h-auto"
          />
        </div>

        {/* Título do Formulário */}
        <div className="mb-6 text-center lg:text-left">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
            Bem-vindo de volta
          </h2>
          <p className="text-gray-500 text-base">
            Entre na sua conta para continuar
          </p>
        </div>

        {/* Formulário */}
        <div className="flex-1 flex items-start justify-center lg:justify-start pt-2">
          <Suspense fallback={
            <div className="w-full max-w-sm space-y-5 animate-pulse">
              <div className="h-12 bg-gray-200 rounded-xl"></div>
              <div className="h-12 bg-gray-200 rounded-xl"></div>
              <div className="h-14 bg-gray-200 rounded-xl"></div>
            </div>
          }>
            <LoginFormWrapper />
          </Suspense>
        </div>

        {/* Mobile - Por que se cadastrar? */}
        <div className="lg:hidden mt-8 pt-6 border-t border-gray-100">
          <div className="p-4 bg-yellow-50 rounded-xl">
            <p className="text-sm font-medium text-gray-700 mb-3">Por que se cadastrar?</p>
            <ul className="space-y-2">
              {benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-4 h-4 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                    <Check size={10} className="text-yellow-600" />
                  </div>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}