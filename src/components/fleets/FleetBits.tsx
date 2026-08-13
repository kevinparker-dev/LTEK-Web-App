'use client';

import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { percent } from '@/lib/format';
import type { AccountType } from '@/lib/types';

/**
 * Account type and compliance-health presentation.
 *
 * `AccountType` has no entry in lib/constants, so its label and colour live
 * here — the only place either is written down.
 */
const ACCOUNT_TYPE_CONFIG: Record<
  AccountType,
  { label: string; badge: string; dot: string }
> = {
  fleet: {
    label: 'Fleet',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
  },
  owner_operator: {
    label: 'Owner-Operator',
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500',
  },
};

export function AccountTypeBadge({
  type,
  size = 'sm',
}: {
  type: AccountType;
  size?: 'sm' | 'md';
}) {
  const config = ACCOUNT_TYPE_CONFIG[type];
  return (
    <Badge tone={config.badge} dot={config.dot} size={size}>
      {config.label}
    </Badge>
  );
}

export function accountTypeLabel(type: AccountType): string {
  return ACCOUNT_TYPE_CONFIG[type].label;
}

/**
 * Share of a fleet's compliance records that are not overdue. Colour is paired
 * with the number itself so it is never the only signal.
 */
export function ComplianceHealthBar({
  value,
  records,
  className,
}: {
  /** 0–100. */
  value: number;
  /** Total records behind the number, for the tooltip. */
  records?: number;
  className?: string;
}) {
  const tone =
    value >= 95
      ? { bar: 'bg-emerald-500', text: 'text-emerald-700' }
      : value >= 80
        ? { bar: 'bg-amber-500', text: 'text-amber-700' }
        : { bar: 'bg-red-500', text: 'text-red-700' };

  return (
    <div
      className={cn('flex items-center justify-end gap-2', className)}
      title={
        records === undefined
          ? undefined
          : `${records} inspection ${records === 1 ? 'record' : 'records'} tracked`
      }
    >
      <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200">
        <span
          className={cn('block h-full rounded-full', tone.bar)}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
        />
      </span>
      <span className={cn('tabular w-9 text-right text-sm font-medium', tone.text)}>
        {percent(value)}
      </span>
    </div>
  );
}
