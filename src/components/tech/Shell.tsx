'use client';

/**
 * Technician app chrome.
 *
 * This is a phone screen used in a workshop, often with gloves on: dark top
 * bar, fixed bottom navigation, nothing smaller than a 44px tap target, and no
 * interaction that depends on hover.
 */

import { ClipboardList, LayoutGrid, Monitor } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { PersonaSwitcher } from '@/components/shell/PersonaSwitcher';
import { cn } from '@/lib/cn';
import { useDemo } from '@/lib/store';
import type { StaffMember } from '@/lib/types';

/** The demo has no authentication — this is the technician holding the phone. */
export const SIGNED_IN_TECH_ID = 'stf-sebastian';

export function useSignedInTech(): StaffMember | undefined {
  const staff = useDemo((s) => s.staff);
  return useMemo(
    () => staff.find((member) => member.id === SIGNED_IN_TECH_ID),
    [staff],
  );
}

const NAV = [
  { href: '/tech', label: 'My Jobs', icon: ClipboardList, exact: false },
  { href: '/jobs', label: 'Board', icon: LayoutGrid, exact: false },
  { href: '/', label: 'Shop view', icon: Monitor, exact: true },
];

export function TechTopBar() {
  const tech = useSignedInTech();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex shrink-0 items-center rounded-lg bg-white px-2 py-1">
          <Image
            src="/ltek-logo.svg"
            alt="LTEK Diagnostics"
            width={116}
            height={31}
            priority
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium tracking-wide text-slate-400 uppercase">
            Signed in
          </p>
          <p className="truncate text-sm font-semibold text-white">
            {tech?.name ?? 'Technician'}
          </p>
        </div>
        <PersonaSwitcher className="shrink-0" />
      </div>
    </header>
  );
}

export function TechBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-900 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-lg">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-semibold transition-colors',
                  active
                    ? 'text-ltek-300'
                    : 'text-slate-400 active:bg-slate-800',
                )}
              >
                <Icon className="size-6" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
