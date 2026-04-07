import Link from 'next/link';
import { ArrowLeft, Bell } from 'lucide-react';
import { NovaVagaForm } from '@/features/dashboard/components/NovaVagaForm';
import { SidebarToggle } from '@/features/dashboard/components/SidebarToggle';
import { VagaBreadcrumb } from '@/features/dashboard/components/VagaBreadcrumb';

export default function NovaVagaPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Topbar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[#E5DDD0]">
        <div className="flex items-center gap-3">
          <SidebarToggle />
          <span className="font-medium text-gray-700 text-sm">Nova Vaga</span>
        </div>
        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors">
          <Bell size={17} />
        </button>
      </header>

      <main className="flex-1 px-6 py-8 max-w-2xl w-full space-y-2">
        {/* Breadcrumb + título */}
        <div className="mb-6">
          <VagaBreadcrumb />
          <h1 className="text-2xl font-bold text-gray-900">Nova contratação</h1>
          <p className="text-gray-400 text-sm mt-1">Monte seu serviço selecionando os profissionais que precisa.</p>
        </div>

        <NovaVagaForm />
      </main>
    </div>
  );
}
