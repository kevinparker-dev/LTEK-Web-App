'use client';

import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Gauge,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Receipt,
  RotateCcw,
  Settings,
  Stethoscope,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { PersonaSwitcher } from '@/components/shell/PersonaSwitcher';
import { cn } from '@/lib/cn';
import { complianceStatus } from '@/lib/format';
import { useDemo } from '@/lib/store';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  /** Badge count key, resolved from store below. */
  badge?: 'approvals' | 'unread' | 'compliance';
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV: NavGroup[] = [
  {
    label: 'Work',
    items: [
      { href: '/', label: 'Dashboard', icon: <LayoutDashboard className="size-4" /> },
      { href: '/jobs', label: 'Job Board', icon: <Wrench className="size-4" />, badge: 'approvals' },
      { href: '/schedule', label: 'Schedule', icon: <CalendarDays className="size-4" /> },
      { href: '/messages', label: 'Messages', icon: <MessageSquare className="size-4" />, badge: 'unread' },
    ],
  },
  {
    label: 'Customers & Equipment',
    items: [
      { href: '/fleets', label: 'Fleets', icon: <Users className="size-4" /> },
      { href: '/units', label: 'Units', icon: <Truck className="size-4" /> },
      { href: '/compliance', label: 'Compliance', icon: <ClipboardCheck className="size-4" />, badge: 'compliance' },
    ],
  },
  {
    label: 'Money',
    items: [
      { href: '/invoices', label: 'Invoices', icon: <Receipt className="size-4" /> },
      { href: '/statements', label: 'Fleet Statements', icon: <FileText className="size-4" /> },
    ],
  },
  {
    label: 'Insight',
    items: [
      { href: '/reports', label: 'Reports', icon: <BarChart3 className="size-4" /> },
      { href: '/diagnostics', label: 'Diagnostics Library', icon: <Stethoscope className="size-4" /> },
    ],
  },
  {
    label: 'Shop',
    items: [
      { href: '/staff', label: 'Staff', icon: <Gauge className="size-4" /> },
      { href: '/settings', label: 'Settings', icon: <Settings className="size-4" /> },
    ],
  },
];

export function ShopShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const jobs = useDemo((s) => s.jobs);
  const threads = useDemo((s) => s.threads);
  const compliance = useDemo((s) => s.compliance);
  const resetDemo = useDemo((s) => s.resetDemo);

  const counts = useMemo(
    () => ({
      approvals: jobs.filter((j) => j.status === 'awaiting_approval').length,
      unread: threads.reduce((sum, t) => sum + t.unreadCount, 0),
      compliance: compliance.filter(
        (c) => complianceStatus(c.expiresAt) === 'overdue',
      ).length,
    }),
    [jobs, threads, compliance],
  );

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <Link href="/" className="flex items-center" onClick={() => setMobileOpen(false)}>
          <Image
            src="/ltek-logo.svg"
            alt="LTEK Diagnostics"
            width={168}
            height={45}
            priority
          />
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                const count = item.badge ? counts[item.badge] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-ltek-50 text-ltek-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      )}
                    >
                      <span className={active ? 'text-ltek-600' : 'text-slate-400'}>
                        {item.icon}
                      </span>
                      <span className="flex-1">{item.label}</span>
                      {count > 0 ? (
                        <span
                          className={cn(
                            'tabular rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                            item.badge === 'compliance'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-ltek-100 text-ltek-800',
                          )}
                        >
                          {count}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={resetDemo}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <RotateCcw className="size-4" />
          Reset demo data
        </button>
      </div>
    </div>
  );

  return (
    /*
      App shell: the outer frame is exactly one viewport tall and never scrolls.
      The sidebar and header are fixed panes; `main` is the only scroll
      container. `h-dvh` rather than `h-screen` so mobile browser chrome does
      not clip the bottom of the page.
    */
    <div className="flex h-dvh overflow-hidden bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-72 shadow-xl">{sidebar}</div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-30 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-500">
              LTEK Diagnostics · Otay Mesa, San Diego
            </p>
          </div>

          <PersonaSwitcher />
        </header>

        {/* The single scroll container for every shop screen. */}
        <main className="scroll-thin min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
