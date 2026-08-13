'use client';

/**
 * Building blocks for the technician screens.
 *
 * Everything here is sized for a gloved thumb: 44px minimum targets, high
 * contrast, and state that reads at arm's length on a phone propped against a
 * toolbox.
 */

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DowntimeClock, JobStatusBadge, PriorityBadge } from '@/components/shared/Domain';
import { cn } from '@/lib/cn';
import type { Fleet, Job, Unit } from '@/lib/types';

/* ------------------------------------------------------------------ */
/* Page furniture                                                      */
/* ------------------------------------------------------------------ */

export function TechPageHeader({
  title,
  subtitle,
  backHref,
  backLabel = 'Back',
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4">
      {backHref ? (
        <Link
          href={backHref}
          className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-ltek-700 active:bg-ltek-50"
        >
          <ChevronLeft className="size-5" />
          {backLabel}
        </Link>
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

export function TechSectionTitle({
  children,
  count,
}: {
  children: ReactNode;
  count?: number;
}) {
  return (
    <h2 className="mb-2 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-500 uppercase">
      {children}
      {count !== undefined ? (
        <span className="tabular rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
          {count}
        </span>
      ) : null}
    </h2>
  );
}

/* ------------------------------------------------------------------ */
/* Big controls                                                        */
/* ------------------------------------------------------------------ */

const BIG_TONES = {
  primary: 'bg-ltek-600 text-white active:bg-ltek-700',
  dark: 'bg-slate-900 text-white active:bg-slate-800',
  light: 'bg-white text-slate-900 ring-1 ring-slate-300 active:bg-slate-100',
} as const;

export function BigLink({
  href,
  icon,
  label,
  hint,
  tone = 'primary',
}: {
  href: string;
  icon: ReactNode;
  label: string;
  hint?: string;
  tone?: keyof typeof BIG_TONES;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex min-h-16 w-full items-center gap-3 rounded-xl px-4 py-3 text-left shadow-sm transition-colors',
        BIG_TONES[tone],
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{label}</span>
        {hint ? (
          <span
            className={cn(
              'block text-xs',
              tone === 'light' ? 'text-slate-500' : 'text-white/75',
            )}
          >
            {hint}
          </span>
        ) : null}
      </span>
      <ChevronRight className="size-5 shrink-0 opacity-70" />
    </Link>
  );
}

export function BigButton({
  onClick,
  children,
  tone = 'primary',
  disabled,
  type = 'button',
}: {
  onClick?: () => void;
  children: ReactNode;
  tone?: keyof typeof BIG_TONES;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold shadow-sm transition-colors',
        BIG_TONES[tone],
        disabled && 'opacity-50',
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Job card                                                            */
/* ------------------------------------------------------------------ */

export function TechJobCard({
  job,
  unit,
  fleet,
  footer,
}: {
  job: Job;
  unit?: Unit;
  fleet?: Fleet;
  footer?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <Link
        href={`/tech/jobs/${job.id}`}
        className="block px-4 py-3.5 active:bg-slate-50"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg leading-tight font-bold text-slate-900">
              Unit {unit?.unitNumber ?? '—'}
            </p>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {unit ? `${unit.year} ${unit.make} ${unit.model}` : 'Unit on file'}
            </p>
          </div>
          <ChevronRight className="mt-1 size-5 shrink-0 text-slate-300" />
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-slate-700">
          {job.complaint}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <JobStatusBadge status={job.status} size="sm" />
          <PriorityBadge priority={job.priority} />
          {job.location === 'mobile' ? (
            <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-violet-200 ring-inset">
              Mobile call
            </span>
          ) : null}
          <span className="ml-auto flex items-center gap-2 text-xs text-slate-500">
            <span className="tabular">{job.jobNumber}</span>
            <DowntimeClock
              checkedInAt={job.checkedInAt}
              readyAt={job.readyAt}
              promisedAt={job.promisedAt}
            />
          </span>
        </div>

        {fleet ? (
          <p className="mt-2 truncate text-xs text-slate-500">{fleet.name}</p>
        ) : null}
      </Link>

      {footer ? (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sticky bars                                                         */
/* ------------------------------------------------------------------ */

/** Sits above the bottom navigation. */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto max-w-lg">{children}</div>
    </div>
  );
}
