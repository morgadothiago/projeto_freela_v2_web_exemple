'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import {
  User,
  Mail,
  Phone,
  Calendar,
  BadgeCheck,
  Building2,
  UserCheck,
  AlertCircle,
  Loader2,
  MapPin,
  FileText,
  Home,
  PanelLeft,
  Bell,
  Edit2,
  Save,
  X,
} from 'lucide-react';
import { getMe, updateMe, type UserProfile } from '@/features/user/services/user.service';
import {
  getContractorById,
  getBusinessContractorById,
  type ContractorProfile,
  type BusinessContractorProfile,
} from '@/features/onboarding/services/contractor.service';
import { useSidebar } from '@/features/dashboard/components/SidebarContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDocument(doc: string) {
  const n = doc.replace(/\D/g, '');
  if (n.length === 11) return n.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (n.length === 14) return n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return doc;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatPhone(phone: string) {
  const n = phone.replace(/\D/g, '');
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return phone;
}

// ─── DataRow ─────────────────────────────────────────────────────────────────

function DataRow({
  icon,
  label,
  value,
  mono = false,
  valueClass = '',
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  valueClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="flex items-center gap-1.5 text-sm text-gray-400 whitespace-nowrap flex-shrink-0">
        {icon}
        {label}
      </span>
      <span className={`text-sm text-gray-800 text-right break-all ${mono ? 'font-mono text-xs' : ''} ${valueClass}`}>
        {value}
      </span>
    </div>
  );
}

// ─── Address parser ───────────────────────────────────────────────────────────
// O onboarding salva o endereço como string: "Logradouro, Numero - [Comp - ]Bairro, Cidade/UF - CEP XXXXX-XXX"
// Esta função decompõe de volta nos campos originais.

function parseAddressString(address: string): Record<string, string> {
  if (!address) return {};
  const cepMatch = address.match(/CEP\s+(\d{5}-\d{3})/);
  const cep = cepMatch ? cepMatch[1] : '';
  const withoutCep = address.replace(/\s*-\s*CEP\s+[\d-]+/, '').trim();
  const parts = withoutCep.split(' - ');
  // parts[0]      → "Logradouro, Numero"
  // parts[1..n-2] → complemento (se existir)
  // parts[n-1]    → "Bairro, Cidade/UF"
  const firstPart = parts[0] ?? '';
  const lastPart = parts[parts.length - 1] ?? '';
  const lastComma = firstPart.lastIndexOf(', ');
  const logradouro = lastComma >= 0 ? firstPart.substring(0, lastComma) : firstPart;
  const numero = lastComma >= 0 ? firstPart.substring(lastComma + 2) : '';
  const complemento = parts.length > 2 ? parts.slice(1, -1).join(' - ') : '';
  const cityUfMatch = lastPart.match(/^(.+),\s*(.+)\/([A-Z]{2})$/);
  const bairro = cityUfMatch ? cityUfMatch[1].trim() : lastPart;
  const cidade = cityUfMatch ? cityUfMatch[2].trim() : '';
  const uf = cityUfMatch ? cityUfMatch[3] : '';
  return { logradouro, numero, complemento, bairro, cidade, uf, cep };
}

// Lê _display do localStorage (salvo pelo onboarding no mesmo device)
function getStoredDisplay(contractorId?: string | null): Record<string, string> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('contractor_profile');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (contractorId && parsed.id && parsed.id !== contractorId) return null;
    return parsed._display ?? null;
  } catch {
    return null;
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MinhaContaPage() {
  const { data: session, status } = useSession();
  const { toggle } = useSidebar();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [residential, setResidential] = useState<ContractorProfile | null>(null);
  const [business, setBusiness] = useState<BusinessContractorProfile | null>(null);
  const [addressDisplay, setAddressDisplay] = useState<Record<string, string> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados para edição do perfil do usuário
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated' || !session?.accessToken) {
      setIsLoading(false);
      return;
    }

    const token = session.accessToken;

    // contractorId e profileType vêm diretamente da sessão (preenchidos no login)
    const contractorId = session.user.contractorId ?? null;
    const profileType = session.user.profileType as 'residential' | 'business' | null;

    const run = async () => {
      // 1. Busca perfil do usuário (sempre)
      try {
        const userProfile = await getMe(token);
        setProfile(userProfile);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados.');
      }

      // 2. Busca dados do contratante via API se houver contractorId na sessão
      if (contractorId) {
        const loadBusiness = async () => {
          const data = await getBusinessContractorById(contractorId, token);
          setBusiness(data);
          // Tenta campos estruturados da API; fallback: localStorage → parse da string
          const stored = getStoredDisplay(contractorId);
          const parsed = data.address ? parseAddressString(data.address) : {};
          const dataAny = data as unknown as Record<string, string>;
          const addr = (field: string) =>
            dataAny[field] ||
            stored?.[field] ||
            parsed[field] ||
            '';
          setAddressDisplay({
            companyName: data.companyName || stored?.companyName || '',
            document: data.document || stored?.document || '',
            segment: data.segment || stored?.segment || '',
            responsibleName: data.responsibleName || stored?.responsibleName || '',
            responsibleEmail: data.responsibleEmail || stored?.responsibleEmail || '',
            phone: data.phone || stored?.phone || '',
            logradouro: addr('logradouro'),
            numero: addr('numero'),
            complemento: addr('complemento'),
            bairro: addr('bairro'),
            cidade: addr('cidade'),
            uf: addr('uf'),
            cep: addr('cep'),
            profileType: 'business',
          });
        };

        const loadResidential = async () => {
          const data = await getContractorById(contractorId, token);
          setResidential(data);
          // Tenta campos estruturados da API; fallback: localStorage → parse da string
          const stored = getStoredDisplay(contractorId);
          const parsed = data.address ? parseAddressString(data.address) : {};
          const dataAny = data as unknown as Record<string, string>;
          const addr = (field: string) =>
            dataAny[field] ||
            stored?.[field] ||
            parsed[field] ||
            '';
          setAddressDisplay({
            name: data.name || stored?.name || '',
            document: data.document || stored?.document || '',
            phone: data.phone || stored?.phone || '',
            logradouro: addr('logradouro'),
            numero: addr('numero'),
            complemento: addr('complemento'),
            bairro: addr('bairro'),
            cidade: addr('cidade'),
            uf: addr('uf'),
            cep: addr('cep'),
            profileType: 'residential',
          });
        };

        try {
          if (profileType === 'business') {
            await loadBusiness();
          } else if (profileType === 'residential') {
            await loadResidential();
          } else {
            // profileType desconhecido — tenta business primeiro, depois residential
            try {
              await loadBusiness();
            } catch {
              await loadResidential();
            }
          }
        } catch (err) {
          // Se o endpoint primário falhou, tenta o outro como fallback
          try {
            if (profileType === 'business') {
              await loadResidential();
            } else {
              await loadBusiness();
            }
          } catch {
            console.error('Erro ao buscar contractor:', err);
          }
        }
      }

      setIsLoading(false);
    };

    run();
  }, [status, session?.accessToken, session?.user?.contractorId, session?.user?.profileType]);

  // Usa profileType da sessão; se null, usa o detectado pelo fallback da API
  const resolvedProfileType = (session?.user?.profileType
    ?? (addressDisplay?.profileType as 'residential' | 'business' | undefined)
    ?? null) as 'residential' | 'business' | null;
  const profileType = resolvedProfileType;
  const hasContractor = !!(residential || business || addressDisplay);

  // Função para iniciar a edição
  const startEditing = () => {
    setEditName(profile?.name ?? '');
    setEditPhone(profile?.phone ?? '');
    setIsEditing(true);
    setSaveError(null);
  };

  // Função para cancelar a edição
  const cancelEditing = () => {
    setIsEditing(false);
    setEditName('');
    setEditPhone('');
    setSaveError(null);
  };

  // Função para salvar as alterações
  const saveProfile = async () => {
    if (!session?.accessToken) return;
    
    setIsSaving(true);
    setSaveError(null);

    try {
      const updated = await updateMe(session.accessToken, {
        name: editName.trim(),
        phone: editPhone.replace(/\D/g, ''),
      });
      setProfile(updated);
      setIsEditing(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setIsSaving(false);
    }
  };

  const userTypeMeta: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
    contractor: { label: 'Contratante', icon: <Building2 size={13} />, color: 'bg-blue-100 text-blue-700' },
    provider:   { label: 'Profissional', icon: <UserCheck size={13} />, color: 'bg-green-100 text-green-700' },
  };

  const sessionUserType = session?.user?.userType;
  const typeInfo = sessionUserType ? (userTypeMeta[sessionUserType] ?? null) : null;

  const modalidade =
    profileType === 'business' ? 'Freela Empresa' :
    profileType === 'residential' ? 'Freela em Casa' :
    null;

  // Resolve nome do responsável / empresa para exibição
  const responsibleName = business
    ? (business.responsibleName || addressDisplay?.responsibleName || profile?.name || session?.user?.name || '—')
    : (residential?.name || addressDisplay?.name || profile?.name || session?.user?.name || '—');

  const companyName = business?.companyName ?? addressDisplay?.companyName ?? null;
  const docRaw = business?.document ?? residential?.document ?? addressDisplay?.document ?? null;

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
          <span className="font-medium text-gray-700 text-sm">Minha Conta</span>
        </div>
        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors">
          <Bell size={17} />
        </button>
      </header>

      <main className="flex-1 px-6 py-8 space-y-5 max-w-4xl w-full">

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

        {!isLoading && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {/* ── Card: Dados do perfil ── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                    <User size={18} className="text-orange-500" />
                    Dados do perfil
                  </h2>
                  {!isEditing && (
                    <button
                      onClick={startEditing}
                      className="text-sm text-orange-500 hover:text-orange-600 font-medium flex items-center gap-1"
                    >
                      <Edit2 size={14} />
                      Editar
                    </button>
                  )}
                </div>
                
                <div className="flex items-center gap-3">
                  {profile?.avatarUrl ? (
                    <Image
                      src={profile.avatarUrl}
                      alt="Avatar"
                      width={52}
                      height={52}
                      className="rounded-full object-cover ring-2 ring-orange-100"
                    />
                  ) : (
                    <div className="w-[52px] h-[52px] rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                      <User size={24} className="text-orange-500" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-gray-900">
                      {profile?.name ?? session?.user?.name ?? '—'}
                    </p>
                    {typeInfo && (
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full mt-1 ${typeInfo.color}`}>
                        {typeInfo.icon}
                        {typeInfo.label}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-gray-50">
                  {/* Nome - editável */}
                  {isEditing ? (
                    <div className="space-y-1">
                      <label className="text-xs text-gray-400">Nome</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        placeholder="Seu nome"
                      />
                    </div>
                  ) : (
                    <DataRow
                      icon={<User size={15} />}
                      label="Nome"
                      value={profile?.name ?? session?.user?.name ?? '—'}
                    />
                  )}

                  <DataRow
                    icon={<Mail size={15} />}
                    label="E-mail"
                    value={session?.user?.email ?? '—'}
                  />

                  {/* Telefone - editável */}
                  {isEditing ? (
                    <div className="space-y-1">
                      <label className="text-xs text-gray-400">Telefone</label>
                      <input
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                  ) : (
                    <DataRow
                      icon={<Phone size={15} />}
                      label="Telefone"
                      value={profile?.phone ? formatPhone(profile.phone) : '—'}
                    />
                  )}
                  
                  <DataRow
                    icon={<Calendar size={15} />}
                    label="Membro desde"
                    value={profile?.createdAt ? formatDate(profile.createdAt) : '—'}
                  />

                  {/* Botões de editar/salvar */}
                  {isEditing && (
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={cancelEditing}
                        disabled={isSaving}
                        className="flex-1 py-2 px-4 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                      >
                        <X size={14} className="inline mr-1" />
                        Cancelar
                      </button>
                      <button
                        onClick={saveProfile}
                        disabled={isSaving}
                        className="flex-1 py-2 px-4 rounded-lg bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 size={14} className="inline mr-1 animate-spin" />
                        ) : (
                          <Save size={14} className="inline mr-1" />
                        )}
                        Salvar
                      </button>
                    </div>
                  )}
                  {saveError && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle size={12} />
                      {saveError}
                    </p>
                  )}
                </div>
              </div>

              {/* ── Card: Dados da conta ── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                  <BadgeCheck size={18} className="text-orange-500" />
                  Dados da conta
                </h2>

                <div className="space-y-3">
                  <DataRow
                    label="ID do usuário"
                    value={session?.user?.id ?? '—'}
                    mono
                  />
                  <DataRow
                    label="Tipo de conta"
                    value={typeInfo?.label ?? 'Não definido ainda'}
                    valueClass={!typeInfo ? 'text-gray-400' : ''}
                  />
                  {modalidade && (
                    <DataRow
                      label="Modalidade"
                      value={modalidade}
                      valueClass={profileType === 'business' ? 'text-blue-600 font-medium' : 'text-orange-500 font-medium'}
                    />
                  )}
                  <DataRow
                    label="Perfil completo"
                    value={hasContractor || !session?.onboarding?.nextStep ? 'Sim' : 'Pendente'}
                    valueClass={hasContractor || !session?.onboarding?.nextStep ? 'text-green-600 font-medium' : 'text-yellow-600 font-medium'}
                  />
                </div>
              </div>
            </div>

            {/* ── Card: Endereço ── */}
            {(hasContractor) && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                  {profileType === 'residential'
                    ? <Home size={18} className="text-orange-500" />
                    : <Building2 size={18} className="text-orange-500" />}
                  {profileType === 'business' ? 'Endereço Empresarial' : 'Endereço Residencial'}
                </h2>

                <div className="space-y-3">
                  {profileType === 'business' && companyName && (
                    <DataRow
                      icon={<Building2 size={15} />}
                      label="Empresa"
                      value={companyName}
                    />
                  )}
                  <DataRow
                    icon={<User size={15} />}
                    label="Responsável"
                    value={responsibleName}
                  />
                  {profileType === 'business' && (business?.responsibleEmail || addressDisplay?.responsibleEmail) && (
                    <DataRow
                      icon={<Mail size={15} />}
                      label="E-mail"
                      value={business?.responsibleEmail || addressDisplay?.responsibleEmail || ''}
                    />
                  )}
                  <DataRow
                    icon={<Phone size={15} />}
                    label="Telefone"
                    value={
                      business?.phone || residential?.phone || addressDisplay?.phone
                        ? formatPhone(business?.phone || residential?.phone || addressDisplay?.phone || '')
                        : profile?.phone
                        ? formatPhone(profile.phone)
                        : '—'
                    }
                  />
                  {docRaw && (
                    <DataRow
                      icon={<FileText size={15} />}
                      label={docRaw.replace(/\D/g, '').length === 14 ? 'CNPJ' : 'CPF'}
                      value={formatDocument(docRaw)}
                    />
                  )}
                </div>

                {addressDisplay?.logradouro && (
                  <div className="pt-3 border-t border-gray-50">
                    <p className="text-xs text-gray-400 flex items-center gap-1.5 mb-3">
                      <MapPin size={12} />
                      Localização
                    </p>
                    <div className="bg-orange-50 rounded-xl p-4 space-y-1.5 text-sm text-gray-700">
                      <p className="font-medium">
                        {addressDisplay.logradouro}{addressDisplay.numero ? `, ${addressDisplay.numero}` : ''}
                        {addressDisplay.complemento ? ` - ${addressDisplay.complemento}` : ''}
                      </p>
                      {addressDisplay.bairro && <p className="text-gray-500">{addressDisplay.bairro}</p>}
                      {addressDisplay.cidade && (
                        <p className="text-gray-500">
                          {addressDisplay.cidade}{addressDisplay.uf ? ` - ${addressDisplay.uf}` : ''}
                        </p>
                      )}
                      {addressDisplay.cep && <p className="text-gray-400 text-xs">CEP {addressDisplay.cep}</p>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Card: Dados brutos ── */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-800 mb-4">Dados brutos da API</h2>
              <pre className="bg-gray-50 rounded-xl p-4 text-xs text-gray-600 overflow-auto max-h-64 leading-relaxed">
                {JSON.stringify(
                  {
                    userType: session?.user?.userType,
                    contractorId: session?.user?.contractorId,
                    profileType: session?.user?.profileType,
                    onboarding: session?.onboarding,
                    profile,
                    contractor: residential ?? business,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
