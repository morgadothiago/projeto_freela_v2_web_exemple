'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  LayoutDashboard,
  Calendar,
  Star,
  Plus,
  Menu,
  X,
  User,
  Settings,
  Bell,
  LogOut,
  ChevronUp,
} from 'lucide-react';
import { useSidebar } from './SidebarContext';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const contractorItems: NavItem[] = [
  { label: 'Dashboard',  href: '/dashboard',            icon: <LayoutDashboard size={18} /> },
  { label: 'Agenda',     href: '/dashboard/agenda',     icon: <Calendar size={18} /> },
  { label: 'Avaliações', href: '/dashboard/avaliacoes', icon: <Star size={18} /> },
];

const providerItems: NavItem[] = [
  { label: 'Dashboard',  href: '/dashboard',            icon: <LayoutDashboard size={18} /> },
  { label: 'Agenda',     href: '/dashboard/agenda',     icon: <Calendar size={18} /> },
  { label: 'Avaliações', href: '/dashboard/avaliacoes', icon: <Star size={18} /> },
];

function getInitials(name?: string | null, email?: string | null) {
  if (name) {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'U';
}

// ─── User Menu Popup ─────────────────────────────────────────────────────────

function UserMenuPopup({
  name,
  email,
  initials,
  onClose,
  onLogout,
}: {
  name: string;
  email: string;
  initials: string;
  onClose: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="absolute bottom-full left-0 mb-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs font-bold">{initials}</span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
          <p className="text-xs text-gray-400 truncate">{email}</p>
        </div>
      </div>

      {/* Menu items */}
      <div className="py-1.5">
        <Link
          href="/dashboard/perfil"
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <User size={16} className="text-gray-400" />
          Minha Conta
        </Link>
        <Link
          href="/dashboard/configuracoes"
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Settings size={16} className="text-gray-400" />
          Configurações
        </Link>
        <Link
          href="/dashboard/notificacoes"
          onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Bell size={16} className="text-gray-400" />
          Notificações
        </Link>
      </div>

      {/* Divider + Sair */}
      <div className="border-t border-gray-100 py-1.5">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
        >
          <LogOut size={16} />
          Sair
        </button>
      </div>
    </div>
  );
}

// ─── User Footer Button ───────────────────────────────────────────────────────

function UserFooter({
  initials,
  displayName,
  email,
  isOpen: sidebarOpen,
}: {
  initials: string;
  displayName: string;
  email: string;
  isOpen: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { logout } = useAuth();

  // Close on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [menuOpen]);

  return (
    <div
      ref={ref}
      className={`relative border-t border-gray-100 ${sidebarOpen ? 'px-4 py-4' : 'px-2.5 py-4'}`}
    >
      {menuOpen && (
        <UserMenuPopup
          name={displayName}
          email={email}
          initials={initials}
          onClose={() => setMenuOpen(false)}
          onLogout={logout}
        />
      )}

      <button
        onClick={() => setMenuOpen((v) => !v)}
        className={`flex items-center gap-3 hover:bg-gray-50 rounded-xl transition-colors ${
          sidebarOpen ? 'w-full px-2 py-2' : 'w-9 h-9 justify-center'
        }`}
        title={!sidebarOpen ? displayName : undefined}
      >
        <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
          <span className="text-white text-xs font-bold">{initials}</span>
        </div>
        {sidebarOpen && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-sm font-medium text-gray-800 truncate">{displayName}</p>
              <p className="text-xs text-gray-400 truncate">{email}</p>
            </div>
            <ChevronUp
              size={14}
              className={`text-gray-400 flex-shrink-0 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
            />
          </>
        )}
      </button>
    </div>
  );
}

// ─── Main Sidebar ─────────────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isOpen } = useSidebar();
  const { logout } = useAuth();

  const userType = session?.user?.userType ?? null;
  const items = userType === 'provider' ? providerItems : contractorItems;

  const displayName =
    session?.user?.name ??
    session?.user?.email?.split('@')[0] ??
    'Usuário';

  const email = session?.user?.email ?? '';
  const initials = getInitials(session?.user?.name, session?.user?.email);

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      {items.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={!isOpen ? item.label : undefined}
            className={`flex items-center gap-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            } ${isOpen ? 'px-3 py-2.5' : 'w-9 h-9 justify-center'}`}
          >
            <span className={isActive ? 'text-gray-700' : 'text-gray-400'}>
              {item.icon}
            </span>
            {isOpen && item.label}
          </Link>
        );
      })}
    </>
  );

  return (
    <>
      {/* ── Mobile topbar ── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-gray-100 flex items-center justify-between px-4 h-14">
        <Image src="/logo-freela-new.png" alt="FreeLa" width={80} height={26} className="h-auto" />
        <button
          onClick={() => setMobileOpen(true)}
          className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-600"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile drawer ── */}
      <div className={`lg:hidden fixed top-0 left-0 h-full z-50 w-64 bg-white shadow-2xl transition-transform duration-300 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500"
        >
          <X size={15} />
        </button>
        <div className="flex flex-col h-full">
          <div className="px-5 pt-6 pb-5">
            <Image src="/logo-freela-new.png" alt="FreeLa" width={88} height={28} className="h-auto" />
          </div>
          <div className="px-4 pb-4">
            <Link
              href="/dashboard/vagas/nova"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-all"
            >
              <Plus size={16} strokeWidth={2.5} />
              Publicar Serviço
            </Link>
          </div>
          <nav className="flex-1 px-3 space-y-0.5">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </nav>
          <UserFooter initials={initials} displayName={displayName} email={email} isOpen={true} />
        </div>
      </div>

      {/* ── Desktop sidebar ── */}
      <aside className={`hidden lg:flex flex-col fixed top-0 left-0 h-screen bg-white border-r border-gray-100 z-20 transition-all duration-300 overflow-visible ${
        isOpen ? 'w-56' : 'w-14'
      }`}>
        {/* Logo */}
        <div className={`px-5 pt-5 pb-4 transition-all duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none h-0 py-0 overflow-hidden'}`}>
          <Image src="/logo-freela-new.png" alt="FreeLa" width={88} height={28} className="h-auto" />
        </div>

        {/* CTA */}
        <div className={`transition-all duration-200 ${isOpen ? 'px-4 pb-4' : 'px-2.5 pt-4 pb-3'}`}>
          <Link
            href="/dashboard/vagas/nova"
            title="Publicar Serviço"
            className={`flex items-center justify-center gap-2 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 active:scale-[0.98] transition-all shadow-sm shadow-orange-200 ${
              isOpen ? 'w-full py-2.5 px-4 text-sm' : 'w-9 h-9'
            }`}
          >
            <Plus size={16} strokeWidth={2.5} />
            {isOpen && <span>Publicar Serviço</span>}
          </Link>
        </div>

        {/* Nav */}
        <nav className={`flex-1 space-y-0.5 overflow-y-auto overflow-x-visible ${isOpen ? 'px-3' : 'px-2.5'}`}>
          <NavLinks />
        </nav>

        {/* User footer */}
        <UserFooter initials={initials} displayName={displayName} email={email} isOpen={isOpen} />
      </aside>
    </>
  );
}
