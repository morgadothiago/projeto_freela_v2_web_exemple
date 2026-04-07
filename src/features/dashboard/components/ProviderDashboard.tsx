'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  Briefcase,
  Calendar,
  Star,
  Bell,
  DollarSign,
  Clock,
  MapPin,
  PanelLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useSidebar } from '@/features/dashboard/components/SidebarContext';
import {
  getOpenVacancies,
  getProviderActiveJobs,
  getProviderFutureJobs,
  getProviderCandidacies,
  type Vacancy,
  type ProviderJob,
  type Candidacy,
  type VacancyModule,
} from '@/features/dashboard/services/vacancy.service';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short',
  });
}

function formatCurrency(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function resolveProviderLocally(): { providerId: string | null; module: VacancyModule | null } {
  if (typeof window === 'undefined') return { providerId: null, module: null };
  try {
    const ref = localStorage.getItem('freela_provider_ref');
    if (ref) {
      const r = JSON.parse(ref);
      const mod: VacancyModule | null =
        r?.module === 'bars-restaurants' ? 'bars-restaurants' :
        r?.profileType === 'business' ? 'bars-restaurants' :
        r?.module === 'freela-em-casa' ? 'freela-em-casa' : null;
      return { providerId: r?.providerId ?? null, module: mod };
    }
  } catch { /* ignore */ }
  return { providerId: null, module: null };
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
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

// ─── Job card ─────────────────────────────────────────────────────────────────

function JobCard({ job, href }: { job: ProviderJob | Vacancy; href: string }) {
  const title = 'title' in job ? job.title : undefined;
  const serviceType = 'serviceType' in job ? job.serviceType : undefined;
  const date = 'date' in job ? job.date : undefined;
  const payment = ('payment' in job ? job.payment : undefined) ?? 0;
  const totalAmountInCents = 'totalAmountInCents' in job ? job.totalAmountInCents : undefined;
  const address = 'address' in job ? job.address : undefined;
  const amount: number = totalAmountInCents ?? payment;

  return (
    <Link
      href={href}
      className="bg-white rounded-2xl px-5 py-4 flex items-start justify-between gap-4 hover:shadow-md hover:border-orange-100 border border-transparent transition-all cursor-pointer"
    >
      <div className="space-y-1.5 min-w-0">
        <p className="font-semibold text-gray-900 text-sm truncate">{title ?? 'Serviço'}</p>
        <div className="flex items-center gap-2 flex-wrap">
          {serviceType && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium">
              {serviceType}
            </span>
          )}
          {date && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Calendar size={11} />
              {formatDate(date)}
            </span>
          )}
          {address && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <MapPin size={11} />
              {address.split(',')[0]}
            </span>
          )}
        </div>
      </div>
      {amount > 0 && (
        <p className="text-sm font-semibold text-gray-800 whitespace-nowrap flex-shrink-0">
          {formatCurrency(amount)}
        </p>
      )}
    </Link>
  );
}

// ─── Candidacy pending card ───────────────────────────────────────────────────

function CandidacyPendingCard({ candidacy }: { candidacy: Candidacy }) {
  const vacancyId = candidacy.vacancyId ?? candidacy.vacancyServiceId;
  return (
    <Link
      href={vacancyId ? `/dashboard/vagas/${vacancyId}` : '#'}
      className="bg-white rounded-2xl px-5 py-4 flex items-center justify-between gap-3 hover:shadow-md hover:border-orange-100 border border-transparent transition-all"
    >
      <div className="space-y-1 min-w-0">
        <p className="font-semibold text-gray-900 text-sm">Candidatura enviada</p>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-600 font-semibold border border-yellow-200">
            Aguardando
          </span>
          {candidacy.createdAt && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Clock size={11} />
              {formatDate(candidacy.createdAt)}
            </span>
          )}
        </div>
      </div>
      <ArrowRight size={16} className="text-gray-300 flex-shrink-0" />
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

// ─── Section ─────────────────────────────────────────────────────────────────

function Section({
  title,
  icon,
  count,
  isLoading,
  badge,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  count?: number;
  isLoading: boolean;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="font-semibold text-gray-800 text-sm">{title}</h2>
        {!isLoading && count != null && count > 0 && (
          <span className="text-xs font-bold bg-orange-100 text-orange-500 px-1.5 py-0.5 rounded-full">
            {count}
          </span>
        )}
        {badge}
      </div>
      {isLoading ? (
        <div className="bg-white rounded-2xl px-5 py-8 flex items-center justify-center">
          <Loader2 size={20} className="animate-spin text-gray-300" />
        </div>
      ) : children}
    </section>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export function ProviderDashboard() {
  const { data: session, status } = useSession();
  const { toggle } = useSidebar();

  const [activeJobs,   setActiveJobs]   = useState<ProviderJob[]>([]);
  const [futureJobs,   setFutureJobs]   = useState<ProviderJob[]>([]);
  const [pendingCands, setPendingCands] = useState<Candidacy[]>([]);
  const [openVacancies, setOpenVacancies] = useState<Vacancy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvedModule, setResolvedModule] = useState<VacancyModule | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (status !== 'authenticated' || !session?.accessToken) return;
    if (hasFetched.current) return;
    hasFetched.current = true;

    const token = session.accessToken!;
    const providerId = session.user.contractorId ?? resolveProviderLocally().providerId;
    const localModule = resolveProviderLocally().module;
    const sessionModule: VacancyModule | null =
      session.user.profileType === 'business' ? 'bars-restaurants' :
      session.user.profileType === 'residential' ? 'freela-em-casa' :
      localModule;

    const fetchAll = async (mod: VacancyModule) => {
      setResolvedModule(mod);
      const results = await Promise.allSettled([
        providerId ? getProviderActiveJobs(providerId, token, mod)  : Promise.resolve([]),
        providerId ? getProviderFutureJobs(providerId, token, mod)  : Promise.resolve([]),
        getProviderCandidacies(token, mod),
        getOpenVacancies(token, mod),
      ]);

      const [active, future, cands, open] = results;
      if (active.status  === 'fulfilled') setActiveJobs(active.value);
      if (future.status  === 'fulfilled') setFutureJobs(future.value);
      if (cands.status   === 'fulfilled') setPendingCands((cands.value as Candidacy[]).filter((c) => c.status === 'PENDING'));
      if (open.status    === 'fulfilled') setOpenVacancies(open.value);
    };

    const run = async () => {
      try {
        if (sessionModule) {
          await fetchAll(sessionModule);
        } else {
          try {
            await fetchAll('bars-restaurants');
          } catch {
            await fetchAll('freela-em-casa');
          }
        }
      } catch (e) {
        setFetchError(e instanceof Error ? e.message : 'Erro ao carregar dados.');
      } finally {
        setIsLoading(false);
      }
    };

    run();
  }, [status, session?.accessToken]);

  const rawName = session?.user?.name ?? '';
  const firstName = rawName && !rawName.includes('@')
    ? rawName.split(' ')[0]
    : (session?.user?.email?.split('@')[0] ?? 'usuário');

  const isBusiness = resolvedModule === 'bars-restaurants';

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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Veja suas vagas e oportunidades disponíveis.</p>
          {resolvedModule && (
            <span className={`inline-flex items-center gap-1.5 mt-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
              isBusiness ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-500'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isBusiness ? 'bg-blue-500' : 'bg-orange-400'}`} />
              {isBusiness ? 'Freela Empresa' : 'Freela em Casa'}
            </span>
          )}
        </div>

        {fetchError && (
          <div className="flex items-center gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <AlertCircle size={16} className="flex-shrink-0" />
            {fetchError}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={<DollarSign size={20} />}
            value="R$—"
            label="Ganhos do mês"
          />
          <StatCard
            icon={<Briefcase size={20} />}
            value={isLoading ? '—' : activeJobs.length}
            label="Jobs este mês"
          />
          <StatCard
            icon={<Star size={20} />}
            value="—"
            label="Avaliação"
          />
        </div>

        {/* Vagas Ativas */}
        <Section
          title="Vagas Ativas"
          icon={<Briefcase size={16} className="text-orange-400" />}
          count={activeJobs.length}
          isLoading={isLoading}
        >
          {activeJobs.length > 0 ? (
            <div className="space-y-2">
              {activeJobs.map((j) => (
                <JobCard key={j.id} job={j} href={j.vacancyId ? `/dashboard/vagas/${j.vacancyId}` : '#'} />
              ))}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga ativa no momento" />
          )}
        </Section>

        {/* Vagas Agendadas */}
        <Section
          title="Vagas Agendadas"
          icon={<Calendar size={16} className="text-blue-400" />}
          count={futureJobs.length}
          isLoading={isLoading}
        >
          {futureJobs.length > 0 ? (
            <div className="space-y-2">
              {futureJobs.map((j) => (
                <JobCard key={j.id} job={j} href={j.vacancyId ? `/dashboard/vagas/${j.vacancyId}` : '#'} />
              ))}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga agendada" />
          )}
        </Section>

        {/* Vagas Pendentes */}
        <Section
          title="Vagas Pendentes"
          icon={<Clock size={16} className="text-yellow-500" />}
          count={pendingCands.length}
          isLoading={isLoading}
        >
          {pendingCands.length > 0 ? (
            <div className="space-y-2">
              {pendingCands.map((c) => (
                <CandidacyPendingCard key={c.id} candidacy={c} />
              ))}
            </div>
          ) : (
            <EmptyState message="Nenhuma candidatura pendente" />
          )}
        </Section>

        {/* Vagas Disponíveis */}
        <Section
          title="Vagas Disponíveis"
          icon={<MapPin size={16} className="text-green-500" />}
          count={openVacancies.length}
          isLoading={isLoading}
          badge={
            <span className="text-[10px] font-semibold bg-green-50 text-green-600 px-2 py-0.5 rounded-full border border-green-200">
              Para seu perfil
            </span>
          }
        >
          {openVacancies.length > 0 ? (
            <div className="space-y-2">
              {openVacancies.slice(0, 5).map((v) => (
                <JobCard key={v.id} job={v} href={`/dashboard/vagas/${v.id}`} />
              ))}
              {openVacancies.length > 5 && (
                <button className="w-full py-3 rounded-2xl bg-white border border-gray-100 text-sm font-semibold text-orange-500 hover:bg-orange-50 transition-colors flex items-center justify-center gap-2">
                  Ver todas no mapa <ArrowRight size={15} />
                </button>
              )}
            </div>
          ) : (
            <EmptyState message="Nenhuma vaga disponível no momento" />
          )}
        </Section>
      </main>
    </div>
  );
}
