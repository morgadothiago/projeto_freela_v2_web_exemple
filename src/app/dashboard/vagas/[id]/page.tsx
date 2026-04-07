'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  DollarSign,
  Briefcase,
  Users,
  MapPin,
  CheckCircle2,
  Circle,
  Loader2,
  AlertCircle,
  Check,
  X,
  Eye,
  Star,
  PanelLeft,
} from 'lucide-react';
import Link from 'next/link';
import { useSidebar } from '@/features/dashboard/components/SidebarContext';
import {
  getVacancyById,
  getCandidaciesForVacancy,
  acceptCandidacy,
  rejectCandidacy,
  applyToVacancy,
  type Vacancy,
  type Candidacy,
  type VacancyModule,
} from '@/features/dashboard/services/vacancy.service';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
}

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcDuration(start: string, end: string): string {
  const diff = new Date(end).getTime() - new Date(start).getTime();
  const h = Math.round(diff / 3600000);
  return h > 0 ? `${h} hora${h !== 1 ? 's' : ''}` : '—';
}

function resolveModuleLocally(): VacancyModule | null {
  if (typeof window === 'undefined') return null;
  try {
    // Provider ref
    const pref = localStorage.getItem('freela_provider_ref');
    if (pref) {
      const r = JSON.parse(pref);
      if (r?.module === 'bars-restaurants') return 'bars-restaurants';
      if (r?.module === 'freela-em-casa') return 'freela-em-casa';
      if (r?.profileType === 'business') return 'bars-restaurants';
      if (r?.profileType === 'residential') return 'freela-em-casa';
    }
    // Contractor ref
    const ref = localStorage.getItem('freela_contractor_ref');
    if (ref) {
      const r = JSON.parse(ref);
      if (r?.profileType === 'business') return 'bars-restaurants';
      if (r?.profileType === 'residential') return 'freela-em-casa';
    }
    const cp = localStorage.getItem('contractor_profile');
    if (cp) {
      const p = JSON.parse(cp);
      const pt = p?._display?.profileType;
      if (pt === 'business') return 'bars-restaurants';
      if (pt === 'residential') return 'freela-em-casa';
    }
  } catch { /* ignore */ }
  return null;
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const vacancyStatusMap: Record<string, { label: string; className: string }> = {
  OPEN:      { label: 'Aberta',     className: 'bg-green-100 text-green-700' },
  FILLED:    { label: 'Preenchida', className: 'bg-blue-100 text-blue-700' },
  CLOSED:    { label: 'Concluída',  className: 'bg-gray-100 text-gray-600' },
  CANCELLED: { label: 'Cancelada',  className: 'bg-red-100 text-red-600' },
};

// ─── Timelines ────────────────────────────────────────────────────────────────

const TIMELINE_STEPS_CONTRACTOR = [
  'Contratação',
  'Pagamento',
  'Início do Trabalho',
  'Término do Trabalho',
  'Feedback',
];

const TIMELINE_STEPS = TIMELINE_STEPS_CONTRACTOR;

const TIMELINE_STEPS_PROVIDER = [
  'Aceite da Vaga',
  'Início',
  'Final',
  'Pagamento',
];

function getTimelineStep(vacancy: Vacancy, acceptedCount: number): number {
  // 0-indexed: which step is the current/active one
  if (vacancy.status === 'CANCELLED') return 0;
  if (vacancy.status === 'CLOSED') return 4; // all done
  if (vacancy.status === 'FILLED') return 2; // trabalho em andamento
  if (acceptedCount > 0) return 1; // tem aceito → aguardando pagamento
  return 0; // só contratação feita
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name, avatarUrl, size = 40 }: { name?: string; avatarUrl?: string | null; size?: number }) {
  const initials = (name ?? '??').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  const colors = ['bg-orange-200', 'bg-blue-200', 'bg-green-200', 'bg-purple-200', 'bg-pink-200'];
  const color = colors[(name?.charCodeAt(0) ?? 0) % colors.length];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`${color} rounded-full flex items-center justify-center flex-shrink-0 text-gray-700 font-bold`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}

// ─── Candidacy card ───────────────────────────────────────────────────────────

function CandidacyCard({
  candidacy,
  module,
  token,
  onUpdate,
}: {
  candidacy: Candidacy;
  module: VacancyModule;
  token: string;
  onUpdate: (updated: Candidacy) => void;
}) {
  const [loading, setLoading] = useState<'accept' | 'reject' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const provider = candidacy.provider;

  const handleAccept = async () => {
    setLoading('accept');
    setError(null);
    try {
      const updated = await acceptCandidacy(candidacy.id, token, module);
      onUpdate({ ...candidacy, ...updated, status: 'ACCEPTED' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao aceitar');
    } finally {
      setLoading(null);
    }
  };

  const handleReject = async () => {
    setLoading('reject');
    setError(null);
    try {
      const updated = await rejectCandidacy(candidacy.id, token, module);
      onUpdate({ ...candidacy, ...updated, status: 'REJECTED' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao recusar');
    } finally {
      setLoading(null);
    }
  };

  const statusBadge = candidacy.status === 'ACCEPTED'
    ? <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">aceito</span>
    : candidacy.status === 'REJECTED'
    ? <span className="text-xs font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">recusado</span>
    : null;

  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-50 last:border-0">
      <div className="flex items-center gap-3 min-w-0">
        <Avatar name={provider?.name} avatarUrl={provider?.avatarUrl} size={42} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-gray-900 text-sm truncate">{provider?.name ?? 'Freelancer'}</p>
            {statusBadge}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{provider?.jobTitle ?? '—'}</p>
          {(provider?.rating != null || provider?.jobCount != null) && (
            <div className="flex items-center gap-2 mt-1">
              {provider?.rating != null && (
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Star size={11} className="text-yellow-400 fill-yellow-400" />
                  {provider.rating.toFixed(1)}
                  {provider.reviewCount != null && (
                    <span className="text-gray-400">({provider.reviewCount})</span>
                  )}
                </span>
              )}
              {provider?.jobCount != null && (
                <span className="text-xs text-gray-400">· {provider.jobCount} jobs</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {error && (
          <span className="text-xs text-red-500 max-w-[100px] text-right">{error}</span>
        )}

        {candidacy.status === 'ACCEPTED' && (
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-orange-50 text-orange-600 border border-orange-200">
            <DollarSign size={13} />
            Pagamento
          </button>
        )}

        {candidacy.status === 'PENDING' && (
          <>
            <button
              onClick={handleAccept}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-colors disabled:opacity-50"
            >
              {loading === 'accept' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              Aceitar
            </button>
            <button
              onClick={handleReject}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors disabled:opacity-50"
            >
              {loading === 'reject' ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />}
              Recusar
            </button>
          </>
        )}

        <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors">
          <Eye size={13} />
          Ver perfil
        </button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VagaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const router = useRouter();
  const { toggle } = useSidebar();

  const [vacancy, setVacancy] = useState<Vacancy | null>(null);
  const [candidacies, setCandidacies] = useState<Candidacy[]>([]);
  const [module, setModule] = useState<VacancyModule | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const hasFetched = useRef(false);

  // Provider-specific
  const [applyState, setApplyState] = useState<'idle' | 'loading' | 'applied' | 'error'>('idle');
  const [applyError, setApplyError] = useState<string | null>(null);

  const isProvider = session?.user?.userType === 'provider';

  const handleApply = async () => {
    if (!session?.accessToken || !module || !id) return;
    setApplyState('loading');
    setApplyError(null);
    try {
      await applyToVacancy(id, session.accessToken, module);
      setApplyState('applied');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro ao se candidatar';
      // 409 = already applied
      if (msg.includes('409') || msg.toLowerCase().includes('already') || msg.toLowerCase().includes('já')) {
        setApplyState('applied');
      }
      // PROFILE_ONBOARDING_REQUIRED = precisa completar onboarding de provider
      else if (msg.includes('PROFILE_ONBOARDING_REQUIRED') || msg.includes('Contractor profile required')) {
        setApplyState('error');
        setApplyError('Complete seu perfil de provider para se candidatar');
        // Redireciona para onboarding de provider
        setTimeout(() => window.location.href = '/onboarding/provider', 2000);
      } else {
        setApplyState('error');
        setApplyError(msg);
      }
    }
  };

  useEffect(() => {
    const token = session?.accessToken;
    if (!token || !id) return;
    if (hasFetched.current) return;
    hasFetched.current = true;

    const sessionModule: VacancyModule | null =
      session?.user?.profileType === 'business' ? 'bars-restaurants' :
      session?.user?.profileType === 'residential' ? 'freela-em-casa' :
      resolveModuleLocally();

    const fetchData = async (mod: VacancyModule) => {
      const [vac, cands] = await Promise.all([
        getVacancyById(id, token, mod),
        getCandidaciesForVacancy(id, token, mod).catch(() => [] as Candidacy[]),
      ]);
      setVacancy(vac);
      setCandidacies(cands);
      setModule(mod);
    };

    const run = async () => {
      setIsLoading(true);
      try {
        if (sessionModule) {
          await fetchData(sessionModule);
        } else {
          // Detecta módulo via fallback
          try {
            await fetchData('bars-restaurants');
          } catch {
            await fetchData('freela-em-casa');
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erro ao carregar vaga.');
      } finally {
        setIsLoading(false);
      }
    };

    run();
  }, [session?.accessToken, id]);

  const accepted = candidacies.filter((c) => c.status === 'ACCEPTED');
  const pending  = candidacies.filter((c) => c.status === 'PENDING');
  const rejected = candidacies.filter((c) => c.status === 'REJECTED');

  const tabCounts = { all: candidacies.length, pending: pending.length, accepted: accepted.length, rejected: rejected.length };
  const visibleCandidacies =
    activeTab === 'pending'  ? pending  :
    activeTab === 'accepted' ? accepted :
    activeTab === 'rejected' ? rejected :
    candidacies;

  const timelineStep = vacancy ? getTimelineStep(vacancy, accepted.length) : 0;
  const amount = vacancy ? (vacancy.totalAmountInCents ?? vacancy.payment) : 0;
  const duration = vacancy ? calcDuration(vacancy.startTime, vacancy.endTime) : '—';
  const statusInfo = vacancy ? (vacancyStatusMap[vacancy.status] ?? vacancyStatusMap.OPEN) : null;

  // Provider timeline step
  const providerTimelineStep = vacancy
    ? vacancy.status === 'CLOSED' ? 3
    : vacancy.status === 'FILLED' ? 2
    : applyState === 'applied' ? 1
    : 0
    : 0;

  return (
    <div className="flex flex-col min-h-screen">
      {/* Topbar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[#E5DDD0]">
        <div className="flex items-center gap-3">
          <button
            onClick={toggle}
            className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors"
          >
            <PanelLeft size={18} />
          </button>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <ArrowLeft size={16} />
            Voltar
          </button>
        </div>
        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors">
          <Bell size={17} />
        </button>
      </header>

      <main className={`flex-1 px-4 py-6 max-w-2xl w-full space-y-5 ${isProvider ? 'pb-28' : ''}`}>

        {isLoading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={28} className="animate-spin text-orange-400" />
          </div>
        )}

        {!isLoading && error && (
          <div className="flex items-center gap-2.5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <AlertCircle size={16} className="flex-shrink-0" />
            {error}
          </div>
        )}

        {!isLoading && vacancy && (
          <>
            {/* ── Header da vaga ── */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-gray-900 leading-snug">
                    {vacancy.title}
                    {vacancy.address && (
                      <span className="font-normal text-gray-500"> — {vacancy.address}</span>
                    )}
                  </h1>
                </div>
                {statusInfo && (
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${statusInfo.className}`}>
                    {statusInfo.label}
                  </span>
                )}
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-3 gap-3 mt-5">
                {[
                  { icon: <Calendar size={18} className="text-orange-400" />, value: formatDate(vacancy.date), label: 'Data' },
                  { icon: <Clock size={18} className="text-orange-400" />, value: duration, label: 'Duração' },
                  { icon: <DollarSign size={18} className="text-green-500" />, value: formatCurrency(amount), label: 'Valor/pessoa' },
                  { icon: <Briefcase size={18} className="text-orange-400" />, value: vacancy.serviceType, label: 'Função' },
                  { icon: <Users size={18} className="text-orange-400" />, value: isProvider ? '—' : candidacies.length, label: 'Freelancers' },
                  { icon: <MapPin size={18} className="text-orange-400" />, value: vacancy.address ? vacancy.address.split(',')[0] : '—', label: 'Local' },
                ].map((item) => (
                  <div key={item.label} className="bg-gray-50 rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                    {item.icon}
                    <p className="text-xs font-semibold text-gray-800 truncate w-full text-center">{item.value}</p>
                    <p className="text-[10px] text-gray-400 font-medium">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Descrição (provider view) ── */}
            {isProvider && vacancy.description && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 text-sm mb-3">Descrição</h2>
                <p className="text-sm text-gray-600 leading-relaxed">{vacancy.description}</p>
              </div>
            )}

            {/* ── Freelancers Inscritos (contractor only) ── */}
            {!isProvider && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-800 flex items-center gap-2 text-sm">
                    <Users size={16} className="text-orange-400" />
                    Freelancers Inscritos
                  </h2>
                  {candidacies.length > 0 && (
                    <span className="text-xs text-gray-400 font-medium">
                      {accepted.length}/{candidacies.length} aceitos
                    </span>
                  )}
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-4 flex-wrap">
                  {([
                    { key: 'all',      label: 'Todos' },
                    { key: 'pending',  label: 'Pendentes' },
                    { key: 'accepted', label: 'Aceitos' },
                    { key: 'rejected', label: 'Recusados' },
                  ] as const).map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        activeTab === key
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {label}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        activeTab === key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'
                      }`}>
                        {tabCounts[key]}
                      </span>
                    </button>
                  ))}
                </div>

                {visibleCandidacies.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Nenhum freelancer nesta categoria.</p>
                ) : (
                  <div>
                    {visibleCandidacies.map((c) => (
                      <CandidacyCard
                        key={c.id}
                        candidacy={c}
                        module={module ?? 'freela-em-casa'}
                        token={session!.accessToken!}
                        onUpdate={(updated) =>
                          setCandidacies((prev) => prev.map((x) => x.id === updated.id ? updated : x))
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Linha do Tempo ── */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-semibold text-gray-800 text-sm mb-5">Linha do Tempo</h2>
              <div className="space-y-0">
                {(isProvider ? TIMELINE_STEPS_PROVIDER : TIMELINE_STEPS).map((step, i) => {
                  const currentStep = isProvider ? providerTimelineStep : timelineStep;
                  const isDone    = i < currentStep;
                  const isCurrent = i === currentStep;

                  return (
                    <div key={step} className="flex items-start gap-3">
                      {/* Ícone + linha */}
                      <div className="flex flex-col items-center">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          isDone    ? 'bg-orange-500 border-orange-500' :
                          isCurrent ? 'bg-white border-orange-500' :
                          'bg-white border-gray-200'
                        }`}>
                          {isDone && <Check size={10} className="text-white" strokeWidth={3} />}
                          {isCurrent && <div className="w-2 h-2 rounded-full bg-orange-500" />}
                        </div>
                        {i < (isProvider ? TIMELINE_STEPS_PROVIDER : TIMELINE_STEPS).length - 1 && (
                          <div className={`w-0.5 h-8 mt-0.5 ${isDone ? 'bg-orange-300' : 'bg-gray-100'}`} />
                        )}
                      </div>

                      {/* Label */}
                      <p className={`text-sm pt-0.5 pb-8 ${
                        isDone    ? 'text-orange-500 font-medium' :
                        isCurrent ? 'text-orange-500 font-semibold' :
                        'text-gray-400'
                      } ${i === (isProvider ? TIMELINE_STEPS_PROVIDER : TIMELINE_STEPS).length - 1 ? 'pb-0' : ''}`}>
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>

      {/* ── Se Aplicar (provider sticky button) ── */}
      {isProvider && vacancy && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4 shadow-lg">
          {applyError && (
            <p className="text-xs text-red-500 text-center mb-2 flex items-center justify-center gap-1">
              <AlertCircle size={12} /> {applyError}
            </p>
          )}
          <button
            onClick={handleApply}
            disabled={applyState === 'loading' || applyState === 'applied' || vacancy.status !== 'OPEN'}
            className={`w-full py-4 rounded-xl font-semibold text-base transition-all flex items-center justify-center gap-2 ${
              applyState === 'applied'
                ? 'bg-green-500 text-white cursor-default'
                : vacancy.status !== 'OPEN'
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-orange-500 text-white hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-200 disabled:opacity-60'
            }`}
          >
            {applyState === 'loading' ? (
              <><Loader2 size={18} className="animate-spin" /> Enviando...</>
            ) : applyState === 'applied' ? (
              <><Check size={18} /> Candidatura Enviada</>
            ) : vacancy.status !== 'OPEN' ? (
              'Vaga Encerrada'
            ) : (
              'Se Aplicar →'
            )}
          </button>
        </div>
      )}
    </div>
  );
}
