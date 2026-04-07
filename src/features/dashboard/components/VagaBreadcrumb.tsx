'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useSession } from 'next-auth/react';

export function VagaBreadcrumb() {
  const { data: session } = useSession();
  const profileType = session?.user?.profileType as 'residential' | 'business' | null | undefined;
  const label = profileType === 'business' ? 'Freela Empresa' : 'Freela em Casa';

  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1.5 text-xs text-orange-400 font-medium hover:text-orange-500 transition-colors mb-3"
    >
      <ArrowLeft size={13} />
      {label}
    </Link>
  );
}
