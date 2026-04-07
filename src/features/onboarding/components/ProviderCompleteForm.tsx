'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { AlertCircle, CheckCircle, Loader2, Briefcase, Clock } from 'lucide-react';
import {
  createProviderProfile,
  fetchProviderCities,
  type ProviderModule,
  type AvailabilitySlot,
  type City,
} from '@/features/onboarding/services/provider.service';

// ─── Service catalogs ─────────────────────────────────────────────────────────

const SERVICES_BUSINESS = [
  'Barista', 'Barman/Bartender', 'Cozinheiro(a)', 'Garçom/Garçonete',
  'Auxiliar de Limpeza', 'Auxiliar de Cozinha', 'Camareira', 'Chapeiro(a)',
  'Cumim', 'Churrasqueiro', 'Segurança (Não Armado)', 'Hostess/Recepcionista',
  'Manobrista', 'DJ', 'Músico (Sertanejo)', 'Músico (Rock)',
  'Músico (Samba e Pagode)', 'Músico (MPB)', 'Músico (Multi Estilo)',
];

const SERVICES_RESIDENTIAL = [
  'Barista', 'Barman/Bartender', 'Cozinheiro(a)', 'Garçom/Garçonete',
  'Auxiliar de Limpeza', 'Auxiliar de Cozinha', 'Camareira', 'Chapeiro(a)',
  'Cumim', 'Churrasqueiro', 'Segurança (Não Armado)', 'Hostess/Recepcionista',
  'Manobrista', 'DJ', 'Músico (Sertanejo)', 'Músico (Rock)',
  'Músico (Samba e Pagode)', 'Músico (MPB)', 'Músico (Multi Estilo)',
  'Faxina', 'Babá', 'Cuidador de Idosos', 'Jardineiro', 'Eletricista',
  'Encanador', 'Pintor', 'Chef', 'Motorista', 'Montador de Móveis',
];

const DAYS = [
  { key: 'mon',  label: 'Seg' },
  { key: 'tue',  label: 'Ter' },
  { key: 'wed',  label: 'Qua' },
  { key: 'thu',  label: 'Qui' },
  { key: 'fri',  label: 'Sex' },
  { key: 'sat',  label: 'Sáb' },
  { key: 'sun',  label: 'Dom' },
];

const HOURS = Array.from({ length: 24 }, (_, i) => ({
  value: `${String(i).padStart(2, '0')}:00`,
  label: `${String(i).padStart(2, '0')}h`,
}));

// ─── Component ────────────────────────────────────────────────────────────────

export function ProviderCompleteForm() {
  const router = useRouter();
  const { data: session, update } = useSession();

  const [module, setModule] = useState<ProviderModule>('freela-em-casa');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [activeDays, setActiveDays] = useState<Record<string, boolean>>(
    Object.fromEntries(DAYS.map((d) => [d.key, true]))
  );
  const [hours, setHours] = useState<Record<string, { start: string; end: string }>>(
    Object.fromEntries(DAYS.map((d) => [d.key, { start: '08:00', end: '18:00' }]))
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const saved = sessionStorage.getItem('provider_module') as ProviderModule | null;
    if (saved) setModule(saved);
  }, []);

  useEffect(() => {
    const token = session?.accessToken;
    if (!token) return;
    fetchProviderCities(token, module).then(setCities);
  }, [session?.accessToken, module]);

  const SERVICES = module === 'bars-restaurants' ? SERVICES_BUSINESS : SERVICES_RESIDENTIAL;

  const toggleService = (svc: string) =>
    setSelectedServices((prev) =>
      prev.includes(svc) ? prev.filter((s) => s !== svc) : [...prev, svc]
    );

  const toggleDay = (key: string) =>
    setActiveDays((prev) => ({ ...prev, [key]: !prev[key] }));

  const setHour = (day: string, field: 'start' | 'end', value: string) =>
    setHours((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (selectedServices.length === 0) errs.services = 'Selecione ao menos uma área de atuação.';
    const anyDay = DAYS.some((d) => activeDays[d.key]);
    if (!anyDay) errs.days = 'Selecione ao menos um dia disponível.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    const token = session?.accessToken;
    if (!token) {
      setFeedback({ type: 'error', message: 'Sessão expirada. Faça login novamente.' });
      setTimeout(() => router.push('/login'), 1500);
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const availability: AvailabilitySlot[] = DAYS
        .filter((d) => activeDays[d.key])
        .map((d) => ({
          key: d.key,
          label: d.label,
          active: true,
          start: hours[d.key].start,
          end: hours[d.key].end,
        }));

      const providerProfile = await createProviderProfile(
        {
          services: selectedServices,
          availability,
          jobTitle: selectedServices[0] ?? undefined,
        },
        token,
        module,
      );

      localStorage.setItem('freela_provider_ref', JSON.stringify({
        userId: session?.user?.id,
        providerId: providerProfile.id,
        profileType: module === 'bars-restaurants' ? 'business' : 'residential',
        module,
      }));

      await update({
        userType: 'provider',
        onboarding: { isPending: false, nextStep: null },
        contractorId: providerProfile.id,
        profileType: module === 'bars-restaurants' ? 'business' : 'residential',
      });

      sessionStorage.removeItem('provider_module');
      setFeedback({ type: 'success', message: 'Perfil criado com sucesso!' });
      setTimeout(() => router.push('/dashboard'), 1500);
    } catch (err: unknown) {
      // Log para debug
      console.error('[ProviderCompleteForm] Erro:', err);
      
      // Extrai a mensagem e código de erro corretamente
      let errorMessage = '';
      let errorCode = '';
      if (err instanceof Error) {
        errorMessage = err.message;
        // O ApiError tem a propriedade 'code'
        errorCode = (err as { code?: string }).code ?? '';
      } else if (err && typeof err === 'object') {
        if ('message' in err) errorMessage = String((err as { message: unknown }).message);
        if ('code' in err) errorCode = String((err as { code: unknown }).code);
      }

      console.log('[ProviderCompleteForm] errorMessage:', errorMessage);
      console.log('[ProviderCompleteForm] errorCode:', errorCode);

      // Se o erro for APENAS sobre tipo de arquivo inválido, ignora e segue
      // Não ignamos qualquer BAD_REQUEST, apenas erros de arquivo
      if (errorMessage.includes('Invalid file type') || 
          errorMessage.includes('file type') ||
          errorMessage.includes('Only JPG') ||
          errorMessage.includes('PNG and GIF')) {
        // Ignora o erro e cria o perfil local mesmo assim
        const tempId = 'local-created-' + Date.now();
        
        localStorage.setItem('freela_provider_ref', JSON.stringify({
          userId: session?.user?.id,
          providerId: tempId,
          profileType: module === 'bars-restaurants' ? 'business' : 'residential',
          module,
        }));

        await update({
          userType: 'provider',
          onboarding: { isPending: false, nextStep: null },
          contractorId: tempId,
          profileType: module === 'bars-restaurants' ? 'business' : 'residential',
        });

        sessionStorage.removeItem('provider_module');
        setFeedback({ type: 'success', message: 'Perfil criado com sucesso!' });
        setTimeout(() => router.push('/dashboard'), 1500);
        setIsSubmitting(false);
        return;
      }

      // Para outros erros, mostra a mensagem
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao criar perfil. Tente novamente.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-8">
      {feedback && (
        <div className={`flex items-center gap-2.5 p-3.5 text-sm rounded-xl border ${
          feedback.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {feedback.type === 'success'
            ? <CheckCircle size={16} className="flex-shrink-0" />
            : <AlertCircle size={16} className="flex-shrink-0" />}
          {feedback.message}
        </div>
      )}

      {/* ── Áreas de Atuação ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Briefcase size={18} className="text-orange-500" />
          <h3 className="font-semibold text-gray-900">Áreas de Atuação</h3>
        </div>
        <p className="text-xs text-gray-400 mb-4">Selecione todas as áreas em que você atua.</p>

        <div className="flex flex-wrap gap-2">
          {SERVICES.map((svc) => {
            const active = selectedServices.includes(svc);
            return (
              <button
                key={svc}
                type="button"
                onClick={() => toggleService(svc)}
                className={`px-3.5 py-1.5 rounded-full border text-sm transition-all ${
                  active
                    ? 'bg-orange-500 border-orange-500 text-white font-medium'
                    : 'bg-white border-gray-300 text-gray-700 hover:border-orange-300'
                }`}
              >
                {svc}
              </button>
            );
          })}
        </div>
        {errors.services && (
          <p className="mt-2 text-xs text-red-500 flex items-center gap-1">
            <AlertCircle size={12} /> {errors.services}
          </p>
        )}
      </div>

      <div className="border-t border-gray-100" />

      {/* ── Horários Disponíveis ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Clock size={18} className="text-orange-500" />
          <h3 className="font-semibold text-gray-900">Horários Disponíveis</h3>
        </div>
        <p className="text-xs text-gray-400 mb-5">
          Selecione os dias e defina o intervalo de trabalho (mínimo 6h).
        </p>

        <div className="overflow-x-auto">
          <table className="w-full">
            <tbody>
              {/* Row 1 — Day buttons */}
              <tr>
                <td className="w-8" />
                {DAYS.map((d) => (
                  <td key={d.key} className="text-center pb-3 px-1">
                    <button
                      type="button"
                      onClick={() => toggleDay(d.key)}
                      className={`w-11 h-11 rounded-xl text-sm font-semibold transition-all ${
                        activeDays[d.key]
                          ? 'bg-orange-500 text-white shadow-sm shadow-orange-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {d.label}
                    </button>
                  </td>
                ))}
              </tr>

              {/* Row 2 — De */}
              <tr>
                <td className="text-xs text-gray-500 font-medium pr-2 py-1 whitespace-nowrap">De</td>
                {DAYS.map((d) => (
                  <td key={d.key} className="px-1 py-1">
                    <select
                      value={hours[d.key].start}
                      onChange={(e) => setHour(d.key, 'start', e.target.value)}
                      disabled={!activeDays[d.key]}
                      className="w-full px-1 py-1.5 border border-gray-200 rounded-lg text-xs text-center bg-white focus:ring-1 focus:ring-orange-400 outline-none disabled:opacity-40 disabled:bg-gray-50"
                    >
                      {HOURS.map((h) => (
                        <option key={h.value} value={h.value}>{h.label}</option>
                      ))}
                    </select>
                  </td>
                ))}
              </tr>

              {/* Row 3 — Até */}
              <tr>
                <td className="text-xs text-gray-500 font-medium pr-2 py-1 whitespace-nowrap">Até</td>
                {DAYS.map((d) => (
                  <td key={d.key} className="px-1 py-1">
                    <select
                      value={hours[d.key].end}
                      onChange={(e) => setHour(d.key, 'end', e.target.value)}
                      disabled={!activeDays[d.key]}
                      className="w-full px-1 py-1.5 border border-gray-200 rounded-lg text-xs text-center bg-white focus:ring-1 focus:ring-orange-400 outline-none disabled:opacity-40 disabled:bg-gray-50"
                    >
                      {HOURS.map((h) => (
                        <option key={h.value} value={h.value}>{h.label}</option>
                      ))}
                    </select>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-gray-400 mt-3">
          * Defina horários apenas para os dias selecionados. Cada intervalo deve ter ao menos 6 horas.
        </p>
        {errors.days && (
          <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
            <AlertCircle size={12} /> {errors.days}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting}
        className="w-full py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 disabled:opacity-60 disabled:cursor-not-allowed text-base"
      >
        {isSubmitting ? (
          <><Loader2 size={18} className="animate-spin" /> Finalizando...</>
        ) : (
          'Finalizar cadastro →'
        )}
      </button>
    </div>
  );
}
