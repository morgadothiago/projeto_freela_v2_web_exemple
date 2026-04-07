import { SidebarProvider } from '@/features/dashboard/components/SidebarContext';
import { Sidebar } from '@/features/dashboard/components/Sidebar';
import { DashboardShell } from '@/features/dashboard/components/DashboardShell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen bg-[#F0EBE0] flex">
        <Sidebar />
        <DashboardShell>{children}</DashboardShell>
      </div>
    </SidebarProvider>
  );
}
