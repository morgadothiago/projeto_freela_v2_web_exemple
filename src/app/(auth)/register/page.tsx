'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Check } from 'lucide-react';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

const benefits = [
  'Cadastro rápido e 100% gratuito',
  'Avaliações e histórico dos profissionais',
  'Profissionais próximos de você',
  'Trabalhe ou contrate quando precisar',
  'Contratação sem burocracia',
  'Suporte dedicado sempre que precisar',
];

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Lado Esquerdo - Painel Informativo */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 relative overflow-hidden p-12 flex-col">
        {/* Formas geométricas decorativas */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/3 pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-black/10 rounded-full translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
        <div className="absolute top-1/2 right-8 w-32 h-32 bg-white/5 rounded-full pointer-events-none"></div>

        {/* Logo + Voltar */}
        <div className="relative flex items-center justify-between mb-auto">
          <Image
            src="/logo-freela-new.png"
            alt="FreeLa"
            width={110}
            height={36}
            className="h-auto brightness-0 invert"
          />
          <Link
            href="/"
            className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/25 transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
        </div>

        {/* Conteúdo Central */}
        <div className="flex-1 flex flex-col justify-center py-12">
          <span className="inline-block text-white/70 text-xs font-semibold tracking-widest uppercase mb-5">
            Plataforma de serviços
          </span>

          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-5">
            Junte-se à<br />comunidade Freela
          </h1>

          <p className="text-white/80 text-base leading-relaxed mb-10 max-w-sm">
            Conecte-se a oportunidades e profissionais na sua região de forma simples, rápida e segura.
          </p>

          {/* Lista de Benefícios */}
          <ul className="space-y-3.5">
            {benefits.map((benefit, index) => (
              <li key={index} className="flex items-center gap-3 text-white/90 text-sm">
                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 ring-1 ring-white/30">
                  <Check size={11} className="text-white" strokeWidth={3} />
                </div>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        {/* Rodapé */}
        <div className="relative">
          <p className="text-white/40 text-xs">
            © 2026 FreeLa. Todos os direitos reservados.
          </p>
        </div>
      </div>

      {/* Lado Direito - Formulário de Cadastro */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col min-h-screen">
        {/* Header mobile */}
        <div className="lg:hidden flex items-center justify-between px-5 pt-5 pb-2">
          <Link
            href="/"
            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
          <Image
            src="/logo-freela-new.png"
            alt="FreeLa"
            width={90}
            height={30}
            className="h-auto"
          />
          <div className="w-9" />
        </div>

        {/* Conteúdo do formulário — centralizado */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          <div className="w-full max-w-sm">
            {/* Logo desktop */}
            <div className="hidden lg:block mb-8">
              <Image
                src="/logo-freela-new.png"
                alt="FreeLa"
                width={110}
                height={36}
                className="h-auto"
              />
            </div>

            {/* Título */}
            <div className="mb-7">
              <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-1.5">
                Criar conta
              </h2>
              <p className="text-gray-400 text-sm">
                Preencha os dados abaixo para começar
              </p>
            </div>

            {/* Formulário */}
            <Suspense fallback={
              <div className="w-full space-y-4 animate-pulse">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-100 rounded-xl" />
                ))}
                <div className="h-14 bg-gray-100 rounded-xl" />
              </div>
            }>
              <RegisterForm />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}