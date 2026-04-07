'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Users,
  CalendarDays,
  MapPin,
  FileText,
  ChevronUp,
  X,
  Plus,
  Minus,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle,
  Clock,
  Info,
  Building2,
  Home,
  TriangleAlert,
} from 'lucide-react';
import { createVacancy, getContractorVacancies, VacancyModule } from '@/features/dashboard/services/vacancy.service';

// ─── Pricing catalog (valor.md) ──────────────────────────────────────────────

type ServiceItem = {
  id: string;
  title: string;
  serviceType: string;
  emoji: string;
  hourlyRate: number;  // R$
  minHours: number;
  totalMin: number;    // R$ (hourlyRate × minHours)
  freelancerNet: number; // R$
};

const SERVICES_BUSINESS: ServiceItem[] = [
  { id: 'barista',          title: 'Barista',             serviceType: 'barista',          emoji: '☕', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'barman',           title: 'Barman',              serviceType: 'barman',           emoji: '🍹', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'cozinheiro',       title: 'Cozinheiro',          serviceType: 'cozinheiro',       emoji: '👨‍🍳', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'garcom',           title: 'Garçom',              serviceType: 'garcom',           emoji: '🍽️', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'auxiliar-limp',    title: 'Aux. de Limpeza',     serviceType: 'auxiliar-limp',    emoji: '🫧', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'auxiliar-coz',     title: 'Aux. de Cozinha',     serviceType: 'auxiliar-coz',     emoji: '🥘', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'camareira',        title: 'Camareira',           serviceType: 'camareira',        emoji: '🛏️', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'chapeleiro',       title: 'Chapeiro(a)',         serviceType: 'chapeleiro',       emoji: '🎩', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'cumim',            title: 'Cumim',               serviceType: 'cumim',            emoji: '🥄', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'churrasqueiro',    title: 'Churrasqueiro',       serviceType: 'churrasqueiro',    emoji: '🥩', hourlyRate: 25,     minHours: 6, totalMin: 150, freelancerNet: 120 },
  { id: 'seguranca',        title: 'Segurança',           serviceType: 'seguranca',        emoji: '🛡️', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'hostess',          title: 'Hostess',             serviceType: 'hostess',          emoji: '💁', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'manobrista',       title: 'Manobrista',          serviceType: 'manobrista',       emoji: '🚗', hourlyRate: 20,     minHours: 6, totalMin: 120, freelancerNet: 96  },
  { id: 'dj',               title: 'DJ',                  serviceType: 'dj',               emoji: '🎧', hourlyRate: 116.67, minHours: 3, totalMin: 350, freelancerNet: 280 },
  { id: 'musico-sertanejo', title: 'Músico Sertanejo',    serviceType: 'musico-sertanejo', emoji: '🎸', hourlyRate: 150,    minHours: 3, totalMin: 450, freelancerNet: 360 },
  { id: 'musico-rock',      title: 'Músico Rock',         serviceType: 'musico-rock',      emoji: '🎵', hourlyRate: 150,    minHours: 3, totalMin: 450, freelancerNet: 360 },
  { id: 'musico-samba',     title: 'Músico Samba',        serviceType: 'musico-samba',     emoji: '🥁', hourlyRate: 150,    minHours: 3, totalMin: 450, freelancerNet: 360 },
  { id: 'musico-mpb',       title: 'Músico MPB',          serviceType: 'musico-mpb',       emoji: '🎶', hourlyRate: 150,    minHours: 3, totalMin: 450, freelancerNet: 360 },
  { id: 'musico-multi',     title: 'Músico Multi-Estilo', serviceType: 'musico-multi',     emoji: '🎼', hourlyRate: 150,    minHours: 3, totalMin: 450, freelancerNet: 360 },
];

const SERVICES_RESIDENTIAL: ServiceItem[] = [
  { id: 'faxina',        title: 'Faxina',              serviceType: 'faxina',        emoji: '🧹', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'baba',          title: 'Babá',                serviceType: 'baba',          emoji: '👶', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'cuidador',      title: 'Cuidador de Idosos',  serviceType: 'cuidador',      emoji: '👴', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'jardineiro',    title: 'Jardineiro',          serviceType: 'jardineiro',    emoji: '🌿', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'eletricista',   title: 'Eletricista',         serviceType: 'eletricista',   emoji: '⚡', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'encanador',     title: 'Encanador',           serviceType: 'encanador',     emoji: '🔧', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'pintor',        title: 'Pintor',              serviceType: 'pintor',        emoji: '🎨', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'chef',          title: 'Chef',                serviceType: 'chef',          emoji: '👨‍🍳', hourlyRate: 75,  minHours: 4, totalMin: 300, freelancerNet: 240 },
  { id: 'motorista',     title: 'Motorista',           serviceType: 'motorista',     emoji: '🚗', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'montador',      title: 'Montador de Móveis',  serviceType: 'montador',      emoji: '🪑', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'auxiliar-limp', title: 'Aux. de Limpeza',     serviceType: 'auxiliar-limp', emoji: '🫧', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'seguranca',     title: 'Segurança',           serviceType: 'seguranca',     emoji: '🛡️', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'recepcionista', title: 'Recepcionista',       serviceType: 'recepcionista', emoji: '💼', hourlyRate: 40,  minHours: 4, totalMin: 160, freelancerNet: 128 },
  { id: 'garcom',        title: 'Garçom/Garçonete',    serviceType: 'garcom',        emoji: '🍽️', hourlyRate: 50,  minHours: 4, totalMin: 200, freelancerNet: 160 },
  { id: 'barista',       title: 'Barista',             serviceType: 'barista',       emoji: '☕', hourlyRate: 50,  minHours: 4, totalMin: 200, freelancerNet: 160 },
  { id: 'dj',            title: 'DJ',                  serviceType: 'dj',            emoji: '🎧', hourlyRate: 150, minHours: 3, totalMin: 450, freelancerNet: 360 },
  { id: 'musico-sertanejo', title: 'Músico Sertanejo', serviceType: 'musico-sertanejo', emoji: '🎸', hourlyRate: 170, minHours: 3, totalMin: 510, freelancerNet: 408 },
  { id: 'musico-rock',   title: 'Músico Rock',         serviceType: 'musico-rock',   emoji: '🎵', hourlyRate: 170, minHours: 3, totalMin: 510, freelancerNet: 408 },
  { id: 'musico-samba',  title: 'Músico Samba',        serviceType: 'musico-samba',  emoji: '🥁', hourlyRate: 170, minHours: 3, totalMin: 510, freelancerNet: 408 },
  { id: 'musico-mpb',    title: 'Músico MPB',          serviceType: 'musico-mpb',    emoji: '🎶', hourlyRate: 170, minHours: 3, totalMin: 510, freelancerNet: 408 },
  { id: 'musico-multi',  title: 'Músico Multi-Estilo', serviceType: 'musico-multi',  emoji: '🎼', hourlyRate: 170, minHours: 3, totalMin: 510, freelancerNet: 408 },
];

// ─── Types ────────────────────────────────────────────────────────────────────

type ServiceConfig = ServiceItem & {
  people: number;
  startTime: string;
  endTime: string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function calcHours(start: string, end: string): number {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  if (endMin <= startMin) endMin += 24 * 60;
  return Math.max(0, (endMin - startMin) / 60);
}

function toIso(date: string, time: string, nextDay = false): string {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  const dt = new Date(y, m - 1, d + (nextDay ? 1 : 0), h, min, 0);
  return dt.toISOString();
}

function defaultEndTime(minHours: number, startTime: string): string {
  const [h, m] = startTime.split(':').map(Number);
  const totalMin = h * 60 + m + minHours * 60;
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function loadContractorAddress(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('contractor_profile');
    if (!raw) return null;
    const p = JSON.parse(raw);
    const d = p?._display;
    if (d?.logradouro) {
      return `${d.logradouro}${d.numero ? `, ${d.numero}` : ''} - ${d.cidade}, ${d.uf}`;
    }
    return p?.address ?? null;
  } catch { return null; }
}

function getProfileTypeFromSession(session: any): 'residential' | 'business' | null {
  // 1. Sessão NextAuth
  if (session?.user?.profileType === 'business') return 'business';
  if (session?.user?.profileType === 'residential') return 'residential';
  // 2. localStorage (salvo pelo onboarding)
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('contractor_profile');
    if (raw) {
      const p = JSON.parse(raw);
      const pt = p?._display?.profileType;
      if (pt === 'business' || pt === 'residential') return pt;
    }
    const ref = localStorage.getItem('freela_contractor_ref');
    if (ref) {
      const r = JSON.parse(ref);
      if (r?.profileType === 'business' || r?.profileType === 'residential') return r.profileType;
    }
  } catch { /* ignore */ }
  return null; // desconhecido — será resolvido pela API
}

function fmtBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

// ─── Service Config Modal ─────────────────────────────────────────────────────

function ServiceModal({
  service,
  onSave,
  onClose,
}: {
  service: ServiceConfig;
  onSave: (s: ServiceConfig) => void;
  onClose: () => void;
}) {
  const [people, setPeople] = useState(service.people);
  const [startTime, setStartTime] = useState(service.startTime || '08:00');
  const [endTime, setEndTime] = useState(
    service.endTime !== '18:00' ? service.endTime : defaultEndTime(service.minHours, service.startTime || '08:00')
  );

  const hours = calcHours(startTime, endTime);
  const billableHours = Math.max(hours, service.minHours);
  const totalPerPerson = service.hourlyRate * billableHours;
  const grandTotal = totalPerPerson * people;
  const belowMin = hours > 0 && hours < service.minHours;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Configure o serviço</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl">{service.emoji}</span>
              <p className="font-semibold text-gray-900">{service.title}</p>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {fmtBRL(service.hourlyRate)}/h · mínimo {service.minHours}h
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* Pessoas */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Pessoas</p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setPeople((p) => Math.max(1, p - 1))}
              className="w-9 h-9 rounded-full border-2 border-gray-200 flex items-center justify-center text-gray-600 hover:border-orange-400 hover:text-orange-500 transition-colors"
            >
              <Minus size={16} />
            </button>
            <span className="text-2xl font-bold text-gray-900 w-8 text-center">{people}</span>
            <button
              onClick={() => setPeople((p) => p + 1)}
              className="w-9 h-9 rounded-full border-2 border-gray-200 flex items-center justify-center text-gray-600 hover:border-orange-400 hover:text-orange-500 transition-colors"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* Horário */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
            <Clock size={12} /> Horário
          </p>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="flex-1 px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium focus:border-orange-400 outline-none transition-colors"
            />
            <span className="text-gray-400 text-sm font-medium">às</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="flex-1 px-3 py-2.5 border-2 border-orange-400 rounded-xl text-sm font-medium focus:border-orange-500 outline-none transition-colors bg-orange-50"
            />
          </div>
        </div>

        {/* Aviso jornada mínima */}
        {belowMin && (
          <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2.5">
            <TriangleAlert size={14} className="text-yellow-500 flex-shrink-0" />
            <p className="text-xs text-yellow-700">
              Jornada mínima de <strong>{service.minHours}h</strong>. O valor mínimo de {fmtBRL(service.totalMin)}/pessoa será cobrado.
            </p>
          </div>
        )}

        {/* Estimativa de custo */}
        {hours > 0 && (
          <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{fmtBRL(service.hourlyRate)}/h × {billableHours}h × {people} pessoa{people > 1 ? 's' : ''}</span>
              <span className="font-semibold text-gray-800">{fmtBRL(grandTotal)}</span>
            </div>
            <p className="text-[10px] text-gray-400">Estimativa — preço final calculado pelo servidor</p>
          </div>
        )}

        <button
          onClick={() => onSave({ ...service, people, startTime, endTime })}
          className="w-full py-3 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 active:scale-[0.98] transition-all"
        >
          Confirmar
        </button>
      </div>
    </div>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────

function SectionCard({
  icon,
  title,
  subtitle,
  children,
  collapsible = false,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
      <div
        className={`flex items-center justify-between ${collapsible ? 'cursor-pointer' : ''}`}
        onClick={collapsible ? () => setOpen((v) => !v) : undefined}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-400 flex-shrink-0">
            {icon}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{title}</p>
            <p className="text-xs text-orange-400 mt-0.5">{subtitle}</p>
          </div>
        </div>
        {collapsible && (
          <ChevronUp size={18} className={`text-gray-400 transition-transform ${open ? '' : 'rotate-180'}`} />
        )}
      </div>
      {(!collapsible || open) && children}
    </div>
  );
}

// ─── Main Form ────────────────────────────────────────────────────────────────

export function NovaVagaForm() {
  const { data: session } = useSession();
  const router = useRouter();

  const [profileType, setProfileType] = useState<'residential' | 'business'>('residential');
  const [selected, setSelected] = useState<ServiceConfig[]>([]);
  const [configuring, setConfiguring] = useState<ServiceConfig | null>(null);
  const [date, setDate] = useState('');
  const [useMyAddress, setUseMyAddress] = useState(true);
  const [customAddress, setCustomAddress] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [existingCount, setExistingCount] = useState<number | null>(null);
  const [loadingVacancies, setLoadingVacancies] = useState(false);

  const contractorAddress = useRef<string | null>(null);
  const hasFetched = useRef(false);

  useEffect(() => {
    contractorAddress.current = loadContractorAddress();

    const token = session?.accessToken;
    const contractorId = session?.user?.contractorId;

    // Aguarda sessão estar pronta
    if (!token || !contractorId) return;
    // Executa apenas uma vez
    if (hasFetched.current) return;
    hasFetched.current = true;

    const knownPt = getProfileTypeFromSession(session);

    const run = async () => {
      setLoadingVacancies(true);

      // Se profileType já é conhecido, usa direto
      if (knownPt) {
        const module: VacancyModule = knownPt === 'business' ? 'bars-restaurants' : 'freela-em-casa';
        setProfileType(knownPt);
        try {
          const vacancies = await getContractorVacancies(contractorId, token, module);
          setExistingCount(vacancies.length);
        } catch {
          setExistingCount(null);
        } finally {
          setLoadingVacancies(false);
        }
        return;
      }

      // profileType desconhecido — tenta bars-restaurants primeiro, depois freela-em-casa
      try {
        const vacancies = await getContractorVacancies(contractorId, token, 'bars-restaurants');
        setProfileType('business');
        setExistingCount(vacancies.length);
      } catch {
        try {
          const vacancies = await getContractorVacancies(contractorId, token, 'freela-em-casa');
          setProfileType('residential');
          setExistingCount(vacancies.length);
        } catch {
          setExistingCount(null);
        }
      } finally {
        setLoadingVacancies(false);
      }
    };

    run();
  }, [session?.accessToken, session?.user?.contractorId]);

  const isBusiness = profileType === 'business';
  const SERVICES = isBusiness ? SERVICES_BUSINESS : SERVICES_RESIDENTIAL;
  const vacancyModule: VacancyModule = isBusiness ? 'bars-restaurants' : 'freela-em-casa';

  const toggleService = (svc: ServiceItem) => {
    setSelected((prev) => {
      const exists = prev.find((s) => s.id === svc.id);
      if (exists) return prev.filter((s) => s.id !== svc.id);
      const defaultEnd = defaultEndTime(svc.minHours, '08:00');
      const newSvc: ServiceConfig = { ...svc, people: 1, startTime: '08:00', endTime: defaultEnd };
      setConfiguring(newSvc);
      return [...prev, newSvc];
    });
  };

  const openConfig = (svc: ServiceConfig) => setConfiguring({ ...svc });

  const saveConfig = (updated: ServiceConfig) => {
    setSelected((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    setConfiguring(null);
  };

  // Estimativa total de todas as vagas selecionadas
  const grandTotalEstimate = selected.reduce((acc, s) => {
    const hours = Math.max(calcHours(s.startTime, s.endTime), s.minHours);
    return acc + s.hourlyRate * hours * s.people;
  }, 0);

  const totalPeople = selected.reduce((acc, s) => acc + s.people, 0);
  const isValid = selected.length > 0 && date;

  const onSubmit = async () => {
    if (!isValid) {
      setFeedback({ type: 'error', message: 'Selecione ao menos um serviço e informe a data.' });
      return;
    }
    const token = session?.accessToken;
    if (!token) {
      setFeedback({ type: 'error', message: 'Sessão expirada. Faça login novamente.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const address = useMyAddress
        ? (contractorAddress.current ?? undefined)
        : (customAddress || undefined);

      const calls: Promise<unknown>[] = [];
      for (const svc of selected) {
        const [sh, sm] = svc.startTime.split(':').map(Number);
        const [eh, em] = svc.endTime.split(':').map(Number);
        const startMin = sh * 60 + sm;
        const endMin = eh * 60 + em;
        const nextDay = endMin <= startMin;

        for (let i = 0; i < svc.people; i++) {
          calls.push(
            createVacancy(
              {
                title: svc.title,
                serviceType: svc.serviceType,
                date,
                startTime: toIso(date, svc.startTime),
                endTime: toIso(date, svc.endTime, nextDay),
                description: description || undefined,
                address,
              },
              token,
              vacancyModule,
            ),
          );
        }
      }

      await Promise.all(calls);
      setFeedback({ type: 'success', message: `${calls.length} vaga(s) publicada(s) com sucesso!` });
      setTimeout(() => router.push('/dashboard'), 1800);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erro ao publicar. Tente novamente.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {configuring && (
        <ServiceModal
          service={configuring}
          onSave={saveConfig}
          onClose={() => {
            setSelected((prev) =>
              prev.filter((s) => {
                if (s.id !== configuring.id) return true;
                const isNewlyAdded = s.startTime === '08:00' && s.endTime === defaultEndTime(s.minHours, '08:00');
                return !isNewlyAdded;
              })
            );
            setConfiguring(null);
          }}
        />
      )}

      <div className="space-y-4">

        {/* Badge: identificação do módulo do contractor */}
        <div className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
          isBusiness
            ? 'bg-blue-50 border-blue-200'
            : 'bg-orange-50 border-orange-200'
        }`}>
          <div className="flex items-center gap-2.5">
            {isBusiness
              ? <Building2 size={17} className="text-blue-600 flex-shrink-0" />
              : <Home size={17} className="text-orange-500 flex-shrink-0" />
            }
            <div>
              <p className={`text-sm font-semibold ${isBusiness ? 'text-blue-700' : 'text-orange-600'}`}>
                {isBusiness ? 'Freela Empresa' : 'Freela em Casa'}
              </p>
              <p className={`text-xs ${isBusiness ? 'text-blue-500' : 'text-orange-400'}`}>
                {isBusiness
                  ? 'Vagas para bares, restaurantes e eventos'
                  : 'Vagas para serviços residenciais'}
              </p>
            </div>
          </div>
          {loadingVacancies ? (
            <Loader2 size={14} className="animate-spin text-gray-400" />
          ) : existingCount !== null && (
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              isBusiness ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-600'
            }`}>
              {existingCount} vaga{existingCount !== 1 ? 's' : ''} ativa{existingCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* Feedback */}
        {feedback && (
          <div className={`flex items-center gap-2.5 p-4 rounded-xl text-sm border ${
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

        {/* 1. Serviços */}
        <SectionCard
          icon={<Users size={20} />}
          title="Serviços necessários"
          subtitle="Selecione os profissionais"
          collapsible
        >
          <div className="flex flex-wrap gap-2">
            {SERVICES.map((svc) => {
              const isSelected = !!selected.find((s) => s.id === svc.id);
              const config = selected.find((s) => s.id === svc.id);
              return (
                <button
                  key={svc.id}
                  onClick={() => isSelected && config ? openConfig(config) : toggleService(svc)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                    isSelected
                      ? 'bg-orange-50 border-orange-400 text-orange-600 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span>{svc.emoji}</span>
                  <span className="max-w-[90px] truncate">{svc.title}</span>
                  {isSelected && config && config.people > 1 && (
                    <span className="ml-1 text-xs bg-orange-400 text-white rounded-full w-4 h-4 flex items-center justify-center">
                      {config.people}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selected.length > 0 && (
            <div className="pt-3 border-t border-gray-50 space-y-2">
              {selected.map((s) => {
                const hours = Math.max(calcHours(s.startTime, s.endTime), s.minHours);
                const total = s.hourlyRate * hours * s.people;
                return (
                  <div key={s.id} className="flex items-center justify-between bg-orange-50 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 text-xs text-orange-700">
                      <span>{s.emoji}</span>
                      <span className="font-medium">{s.title}</span>
                      <span className="text-orange-400">· {s.people}p · {s.startTime}–{s.endTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-orange-600">{fmtBRL(total)}</span>
                      <button onClick={() => openConfig(s)} className="text-orange-400 hover:text-orange-600 text-xs">✎</button>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between px-3 pt-1">
                <span className="text-xs text-gray-500">{totalPeople} profissional{totalPeople !== 1 ? 'is' : ''} · estimativa</span>
                <span className="text-sm font-bold text-orange-600">{fmtBRL(grandTotalEstimate)}</span>
              </div>
            </div>
          )}
        </SectionCard>

        {/* 2. Data */}
        <SectionCard
          icon={<CalendarDays size={20} />}
          title="Data do evento"
          subtitle="Quando será o serviço?"
        >
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            min={new Date().toISOString().slice(0, 10)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-colors"
          />
        </SectionCard>

        {/* 3. Local */}
        <SectionCard
          icon={<MapPin size={20} />}
          title="Local do evento"
          subtitle={isBusiness ? 'No seu estabelecimento?' : 'No seu endereço?'}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">Usar meu endereço cadastrado</p>
            <button
              onClick={() => setUseMyAddress((v) => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors ${useMyAddress ? 'bg-orange-500' : 'bg-gray-200'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${useMyAddress ? 'translate-x-5' : ''}`} />
            </button>
          </div>
          {useMyAddress && contractorAddress.current && (
            <div className="bg-gray-50 rounded-xl px-4 py-3">
              <p className="text-xs text-gray-400 mb-1">
                {isBusiness ? '🏢 Endereço do estabelecimento' : '🏠 Endereço cadastrado'}
              </p>
              <p className="text-sm text-gray-700">{contractorAddress.current}</p>
            </div>
          )}
          {!useMyAddress && (
            <input
              type="text"
              value={customAddress}
              onChange={(e) => setCustomAddress(e.target.value)}
              placeholder="Digite o endereço do evento"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 outline-none transition-colors"
            />
          )}
        </SectionCard>

        {/* 4. Descrição */}
        <SectionCard
          icon={<FileText size={20} />}
          title="Descrição da vaga"
          subtitle="Descreva detalhes importantes para os freelancers"
        >
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isBusiness
                ? 'Ex: Evento de confraternização para 80 pessoas, traje social obrigatório...'
                : 'Ex: Preciso de profissionais para evento em casa de 50 pessoas...'
            }
            rows={4}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-colors resize-none"
          />
        </SectionCard>

        {/* Info */}
        <div className="flex items-start gap-3 bg-orange-50 border border-orange-200 rounded-2xl px-4 py-3.5">
          <Info size={16} className="text-orange-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-orange-600">Contratação</p>
            <p className="text-xs text-orange-500 mt-0.5">
              Você pode criar vagas 1 hora antes até 3 meses antes do início. O preço final é calculado pelo servidor com base na jornada e tipo de serviço.
            </p>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={onSubmit}
          disabled={isSubmitting || !isValid}
          className="w-full py-4 rounded-2xl font-semibold text-white bg-orange-500 hover:bg-orange-600 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md shadow-orange-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <><Loader2 size={18} className="animate-spin" /> Publicando...</>
          ) : (
            <>Publicar {totalPeople > 0 ? `${totalPeople} Vaga${totalPeople > 1 ? 's' : ''}` : 'Vaga'} <ArrowRight size={18} /></>
          )}
        </button>
      </div>
    </>
  );
}
