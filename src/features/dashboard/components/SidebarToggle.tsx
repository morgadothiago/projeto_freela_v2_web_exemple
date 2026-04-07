'use client';

import { PanelLeft } from 'lucide-react';
import { useSidebar } from './SidebarContext';

export function SidebarToggle() {
  const { toggle } = useSidebar();
  return (
    <button
      onClick={toggle}
      className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-[#E8E2D6] transition-colors"
    >
      <PanelLeft size={18} />
    </button>
  );
}
