'use client';

import type { ReactNode } from 'react';
import { MountGate } from '@/components/shared/MountGate';
import { TechBottomNav, TechTopBar } from '@/components/tech/Shell';

export default function TechLayout({ children }: { children: ReactNode }) {
  return (
    <MountGate>
      <div className="flex min-h-screen flex-col bg-slate-100">
        <TechTopBar />
        <main className="mx-auto w-full max-w-lg flex-1 px-4 py-4 pb-40">
          {children}
        </main>
        <TechBottomNav />
      </div>
    </MountGate>
  );
}
