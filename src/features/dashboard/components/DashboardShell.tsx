'use client';

import { useSidebar } from './SidebarContext';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar();

  return (
    <div
      className={`flex-1 min-h-screen transition-all duration-300 pt-14 lg:pt-0 ${
        isOpen ? 'lg:pl-56' : 'lg:pl-14'
      }`}
    >
      {children}
    </div>
  );
}
