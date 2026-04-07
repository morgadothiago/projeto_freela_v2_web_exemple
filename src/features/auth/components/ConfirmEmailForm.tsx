'use client';

import { useRef, useState, useEffect, useCallback, KeyboardEvent, ClipboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, AlertCircle, Clock, ArrowRight } from 'lucide-react';
import { confirmEmail, resendConfirmationCode } from '@/features/auth/services/auth.service';

const RESEND_TIMEOUT = 60;
const CODE_LENGTH = 6;

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  const masked = '•'.repeat(Math.max(local.length - 2, 4));
  return `${visible}${masked}@${domain}`;
}

interface ConfirmEmailFormProps {
  email: string;
}

export function ConfirmEmailForm({ email }: ConfirmEmailFormProps) {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_TIMEOUT);
  const [canResend, setCanResend] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    if (digit && index < CODE_LENGTH - 1) focusInput(index + 1);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        focusInput(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusInput(index - 1);
    } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!pasted) return;
    const next = Array(CODE_LENGTH).fill('');
    pasted.split('').forEach((char, i) => { next[i] = char; });
    setDigits(next);
    focusInput(Math.min(pasted.length, CODE_LENGTH - 1));
  };

  const code = digits.join('');
  const isComplete = code.length === CODE_LENGTH;

  const handleSubmit = async () => {
    if (!isComplete || isLoading) return;
    setIsLoading(true);
    setFeedback(null);

    try {
      await confirmEmail({ email, code });
      setFeedback({ type: 'success', message: 'E-mail confirmado! Redirecionando...' });
      setTimeout(() => router.push('/onboarding'), 1500);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Código inválido. Tente novamente.',
      });
      setDigits(Array(CODE_LENGTH).fill(''));
      focusInput(0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = useCallback(async () => {
    if (!canResend || isResending) return;
    setIsResending(true);
    setFeedback(null);

    try {
      await resendConfirmationCode(email);
      setCountdown(RESEND_TIMEOUT);
      setCanResend(false);
      setFeedback({ type: 'success', message: 'Novo código enviado!' });
      console.log('[Freela] Reenvio OK para:', email);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao reenviar. Tente novamente.';
      console.error('[Freela] Erro no reenvio:', err);
      setFeedback({
        type: 'error',
        message: `Erro ao enviar código: ${msg}`,
      });
    } finally {
      setIsResending(false);
    }
  }, [canResend, isResending, email]);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="w-full max-w-sm space-y-6">
      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 p-3.5 text-sm rounded-xl border ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle size={16} className="flex-shrink-0" />
          ) : (
            <AlertCircle size={16} className="flex-shrink-0" />
          )}
          {feedback.message}
        </div>
      )}

      {/* OTP inputs */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Código de verificação <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-2.5">
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              className={`w-11 h-12 text-center text-lg font-semibold border-2 rounded-xl outline-none transition-all ${
                digit
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : i === digits.findIndex((d) => !d)
                  ? 'border-orange-400 bg-white ring-2 ring-orange-100'
                  : 'border-gray-200 bg-gray-50 text-gray-700'
              } focus:border-orange-500 focus:ring-2 focus:ring-orange-100`}
            />
          ))}
        </div>
      </div>

      {/* Confirm button */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={!isComplete || isLoading}
        className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
          isComplete && !isLoading
            ? 'bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 focus:ring-4 focus:ring-orange-200'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Confirmando...
          </>
        ) : (
          <>
            <ArrowRight size={18} />
            Confirmar
          </>
        )}
      </button>

      {/* Resend */}
      <div className="text-center">
        {canResend ? (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-sm text-orange-500 hover:text-orange-600 font-medium transition-colors disabled:opacity-50"
          >
            {isResending ? 'Reenviando...' : 'Reenviar código'}
          </button>
        ) : (
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1.5">
            <Clock size={13} />
            Reenviar código em{' '}
            <span className="font-semibold text-gray-600">
              {pad(Math.floor(countdown / 60))}:{pad(countdown % 60)}
            </span>
          </p>
        )}
      </div>

      <p className="text-center text-xs text-gray-400">
        Não recebeu? Verifique a pasta de spam ou lixo eletrônico.
      </p>
    </div>
  );
}
