'use client';

import { Building2, HardHat, Monitor } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const VIEWS = [
  { href: '/', label: 'Shop', icon: Monitor, match: (p: string) => !p.startsWith('/tech') && !p.startsWith('/portal') },
  { href: '/tech', label: 'Tech', icon: HardHat, match: (p: string) => p.startsWith('/tech') },
  { href: '/portal', label: 'Fleet', icon: Building2, match: (p: string) => p.startsWith('/portal') },
];

/**
 * Demo-only view switcher. The prototype has no authentication, so this stands
 * in for "who is looking at the system right now".
 */
export function PersonaSwitcher({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <div
      className={cn(
        'flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5',
        className,
      )}
      title="Switch view — shop staff, technician, or fleet customer"
    >
      {VIEWS.map((view) => {
        const active = view.match(pathname);
        const Icon = view.icon;
        return (
          <Link
            key={view.href}
            href={view.href}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            <Icon className="size-3.5" />
            <span className="hidden sm:inline">{view.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
