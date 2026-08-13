'use client';

import {
  ClipboardCheck,
  LayoutDashboard,
  Receipt,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PortalTab {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
}

const TABS: PortalTab[] = [
  {
    href: '/portal',
    label: 'Overview',
    icon: <LayoutDashboard className="size-4" />,
    exact: true,
  },
  { href: '/portal/units', label: 'My Units', icon: <Truck className="size-4" /> },
  {
    href: '/portal/compliance',
    label: 'Compliance',
    icon: <ClipboardCheck className="size-4" />,
  },
  {
    href: '/portal/invoices',
    label: 'Billing',
    icon: <Receipt className="size-4" />,
  },
];

/**
 * Portal navigation. Lives with the portal pages rather than the customer
 * layout, because booking and approval pages share that layout but have no
 * account behind them.
 */
export function PortalNav({ attention }: { attention?: number }) {
  const pathname = usePathname();

  return (
    <nav className="scroll-thin -mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {TABS.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const badge =
            tab.href === '/portal/compliance' && attention ? attention : 0;

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors sm:px-4',
                  active
                    ? 'bg-ltek-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <span className={active ? 'text-white' : 'text-slate-400'}>
                  {tab.icon}
                </span>
                {tab.label}
                {badge > 0 ? (
                  <span
                    className={cn(
                      'tabular rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                      active ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700',
                    )}
                  >
                    {badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
