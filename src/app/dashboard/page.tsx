'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  Star,
  Bell,
  Plus,
  PanelLeft,
  ArrowRight,
  UserCheck2,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useSidebar } from '@/features/dashboard/components/SidebarContext';
import {
  getContractorVacancies,
  type Vacancy,
} from '@/features/dashboard/services/vacancy.service';
import { ProviderDashboard } from '@/features/dashboard/components/ProviderDashboard';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ─── Status badge ─────────────────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; className: string }> = {
  OPEN:      { label: 'Em Aberto',   className: 'text-orange-500' },
  FILLED:    { label: 'Preenchida',  className: 'text-blue-500' },
  CLOSED:    { label: 'Concluída',   className: 'text-green-600' },
  CANCELLED: { label: 'Cancelada',   className: 'text-gray-400' },
};

// ─── Vacancy Card ─────────────────────────────────────────────────────────────

function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  const status = statusConfig[vacancy.status] ?? statusConfig.OPEN;
  const amount = vacancy.totalAmountInCents ?? vacancy.payment;

  return (
    <Link
      href={`/dashboard/vagas/${vacancy.id}`}
      className="bg-white rounded-2xl px-5 py-4 flex items-start justify-between gap-4 hover:shadow-md hover:border-orange-100 border border-transparent transition-all cursor-pointer"
    >
      <div className="space-y-2 min-w-0">
        <div className="flex items-center gap-3">
          <p className="font-semibold text-gray-900 text-sm">{vacancy.title}</p>
          <span className={`text-xs font-semibold ${status.className}`}>{status.label}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium">
            {vacancy.serviceType}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Calendar size={11} />
            {formatDate(vacancy.date)}
          </span>
        </div>
      </div>
      <p className="text-sm font-semibold text-gray-800 whitespace-nowrap flex-shrink-0">
        {formatCurrency(amount)}
      </p>
    </Link>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-2xl px-5 py-8 flex items-center justify-center">
      <p className="text-sm text-gray-400">{message}</p>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 flex flex-col gap-3">
      <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-400">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-orange-400 font-medium mt-0.5">{label}</p>
      </div>
    </div>
  );
}

// ─── Resolve profileType do localStorage quando a sessão não traz ─────────────

function resolveProfileTypeLocally(): 'residential' | 'business' | null {
  if (typeof window === 'undefined') return null;
  try {
    const ref = localStorage.getItem('freela_contractor_ref');
    if (ref) {
      const r = JSON.parse(ref);
      if (r?.profileType === 'business' || r?.profileType === 'residential') return r.profileType;
    }
    const cp = localStorage.getItem('contractor_profile');
    if (cp) {
      const p = JSON.parse(cp);
      const pt = p?._display?.profileType;
      if (pt === 'business' || pt === 'residential') return pt;
    }
  } catch { /* ignore */ }
  return null;
}

// ─── Resolve providerId do localStorage ────────────────────────────────────────

function resolveProviderIdLocally(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const ref = localStorage.getItem('freela_provider_ref');
    if (ref) {
      const r = JSON.parse(ref);
      if (r?.providerId) return r.providerId;
    }
  } catch { /* ignore */ }
  return null;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvedProfileType, setResolvedProfileType] = useState<'residential' | 'business' | null>(null);
  const hasFetched = useRef(false);

  // Provider: redirect to onboarding if no profile yet
  useEffect(() => {
    if (status !== 'authenticated') return;
    
    // Verifica contractorId na sessão OU no localStorage
    const sessionContractorId = session?.user?.contractorId;
    const localContractorId = resolveProviderIdLocally();
    
    if (session?.user?.userType === 'provider' && !sessionContractorId && !localContractorId) {
      router.replace('/onboarding/provider');
    }
  }, [status, session?.user?.userType, session?.user?.contractorId, router]);

  useEffect(() => {
    if (status !== 'authenticated' || !session?.accessToken) return;
    if (hasFetched.current) return;
    // Providers have their own dashboard
    if (session?.user?.userType === 'provider') return;

    const contractorId = session.user.contractorId;
    if (!contractorId) {
      setIsLoading(false);
      return;
    }

    hasFetched.current = true;
    const token = session.accessToken!;

    // Tenta resolver localmente antes de ir à API
    const sessionPt = (session.user.profileType as 'residential' | 'business' | null)
      ?? resolveProfileTypeLocally();

    const run = async () => {
      // Se já sabemos o tipo, usa direto
      if (sessionPt) {
        const module = sessionPt === 'business' ? 'bars-restaurants' : 'freela-em-casa';
        setResolvedProfileType(sessionPt);
        try {
          const data = await getContractorVacancies(contractorId, token, module);
          setVacancies(data);
        } catch {
          setVacancies([]);
        } finally {
          setIsLoading(false);
        }
        return;
      }

      // Tipo desconhecido — tenta bars-restaurants primeiro, depois freela-em-casa
      try {
        const data = await getContractorVacancies(contractorId, token, 'bars-restaurants');
        setResolvedProfileType('business');
        setVacancies(data);
      } catch {
        try {
          const data = await getContractorVacancies(contractorId, token, 'freela-em-casa');
          setResolvedProfileType('residential');
          setVacancies(data);
        } catch {
          setVacancies([]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    run();
  }, [status, session?.accessToken, session?.user?.contractorId]);

  const { toggle } = useSidebar();

  // Provider dashboard
  if (session?.user?.userType === 'provider' && session?.user?.contractorId) {
    return <ProviderDashboard />;
  }

  const profileType = resolvedProfileType ?? (session?.user?.profileType as 'residential' | 'business' | null);

  const rawName = session?.user?.name ?? '';
  const firstName = rawName && !rawName.includes('@')
    ? rawName.split(' ')[0]
    : (session?.user?.email?.split('@')[0] ?? 'usuário');

  const open      = vacancies.filter((v) => v.status === 'OPEN');
  const filled    = vacancies.filter((v) => v.status === 'FILLED');
  const closed    = vacancies.filter((v) => v.status === 'CLOSED' || v.status === 'CANCELLED');

  return (
    <div className="flex flex-col min-h-screen">
      {/* Topbar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[#E5DDD0]">
        <div className="flex items-center gap-3">
          <button
            onClick={toggle}
            className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors"
            aria-label="Fechar menu lateral"
          >
            <PanelLeft size={18} />
          </button>
          <span className="font-medium text-gray-700 text-sm">Dashboard</span>
        </div>
        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors">
          <Bell size={17} />
        </button>
      </header>

      <main className="flex-1 px-6 pb-10 space-y-6">
        {/* Greeting */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {getGreeting()}, {firstName}
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">Gerencie seus serviços e contratações.</p>
            {profileType && (
              <span className={`inline-flex items-center gap-1.5 mt-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
                profileType === 'business'
                  ? 'bg-blue-50 text-blue-600'
                  : 'bg-orange-50 text-orange-500'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${profileType === 'business' ? 'bg-blue-500' : 'bg-orange-400'}`} />
                {profileType === 'business' ? 'Contratante Empresarial' : 'Contratante Residencial'}
              </span>
            )}
          </div>
          <Link
            href="/dashboard/vagas/nova"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 active:scale-[0.98] transition-all shadow-md shadow-orange-200 flex-shrink-0"
          >
            <Plus size={16} strokeWidth={2.5} />
            Publicar vaga
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={<Briefcase size={20} />}
            value={isLoading ? '—' : open.length}
            label="Vagas em Aberto"
          />
          <StatCard
            icon={<Calendar size={20} />}
            value={isLoading ? '—' : vacancies.length}
            label="Total de Vagas"
          />
          <StatCard
            icon={<Star size={20} />}
            value="—"
            label="Avaliação"
          />
        </div>

        {/* Vagas em Aberto */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold text-gray-800 text-sm">
              <Briefcase size={16} className="text-orange-400" />
              Vagas em Aberto
              {!isLoading && open.length > 0 && (
                <span className="ml-1 text-xs font-bold bg-orange-100 text-orange-500 px-1.5 py-0.5 rounded-full">
                  {open.length}
                </span>
              )}
            </h2>
            {open.length > 0 && (
              <Link
                href="/dashboard/vagas"
                className="flex items-center gap-1 text-xs font-semibold text-orange-500 hover:text-orange-600 transition-colors"
              >
                Ver todas <ArrowRight size={13} />
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="bg-white rounded-2xl px-5 py-8 flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-gray-300" />
            </div>
          ) : open.length > 0 ? (
            <div className="space-y-2">
              {open.map((v) => <VacancyCard key={v.id} vacancy={v} />)}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga em aberto" />
          )}
        </section>

        {/* Vagas Preenchidas */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-semibold text-gray-800 text-sm">
            <UserCheck2 size={16} className="text-green-500" />
            Vagas Preenchidas
          </h2>
          {isLoading ? (
            <div className="bg-white rounded-2xl px-5 py-8 flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-gray-300" />
            </div>
          ) : filled.length > 0 ? (
            <div className="space-y-2">
              {filled.map((v) => <VacancyCard key={v.id} vacancy={v} />)}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga preenchida" />
          )}
        </section>

        {/* Vagas Concluídas */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-semibold text-gray-800 text-sm">
            <CheckCircle2 size={16} className="text-blue-400" />
            Vagas Concluídas
          </h2>
          {isLoading ? (
            <div className="bg-white rounded-2xl px-5 py-8 flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-gray-300" />
            </div>
          ) : closed.length > 0 ? (
            <div className="space-y-2">
              {closed.map((v) => <VacancyCard key={v.id} vacancy={v} />)}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga concluída" />
          )}
        </section>
      </main>
    </div>
  );
}
