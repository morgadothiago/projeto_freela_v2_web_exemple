'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { ConfirmEmailForm } from '@/features/auth/components/ConfirmEmailForm';

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  const masked = '•'.repeat(Math.max(local.length - 2, 4));
  return `${visible}${masked}@${domain}`;
}

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';

  return (
    <div className="w-full max-w-sm">
      {/* Logo desktop */}
      <div className="hidden lg:block mb-8">
        <Image src="/logo-freela-new.png" alt="FreeLa" width={110} height={36} className="h-auto" />
      </div>

      {/* Título */}
      <div className="mb-7">
        <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
          Verifique seu e-mail
        </h2>
        <p className="text-sm text-gray-500 leading-relaxed">
          Enviamos um código de 6 dígitos para{' '}
          <span className="font-semibold text-gray-800">{maskEmail(email)}</span>
        </p>
      </div>

      <ConfirmEmailForm email={email} />
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row-reverse">
      {/* Lado Direito (visual) — laranja */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600 relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-black/10 rounded-full -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="relative text-center max-w-xs">
          <h2 className="text-4xl font-bold text-white mb-4">Quase lá</h2>
          <p className="text-white/80 text-base leading-relaxed">
            Só mais um passo. Confirme seu e-mail para ativar sua conta e começar a usar a plataforma.
          </p>
        </div>
      </div>

      {/* Lado Esquerdo — formulário */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col min-h-screen">
        {/* Header mobile */}
        <div className="lg:hidden flex items-center justify-between px-5 pt-5 pb-2">
          <Link
            href="/login"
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
          <div className="hidden lg:flex w-full max-w-sm mb-4">
            <Link
              href="/login"
              className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft size={18} />
            </Link>
          </div>

          <Suspense fallback={
            <div className="w-full max-w-sm space-y-4 animate-pulse">
              <div className="h-8 bg-gray-100 rounded-xl w-3/4" />
              <div className="h-4 bg-gray-100 rounded-xl" />
              <div className="flex gap-2.5 mt-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="w-11 h-12 bg-gray-100 rounded-xl" />
                ))}
              </div>
              <div className="h-12 bg-gray-100 rounded-xl" />
            </div>
          }>
            <ConfirmEmailContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
