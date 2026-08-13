'use client';

import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { UnitStatus } from '@/lib/types';

/**
 * Unit presentation helpers.
 *
 * `UnitStatus` has no entry in lib/constants, so its labels and colours are
 * defined once here rather than inline at each call site.
 */
const UNIT_STATUS_CONFIG: Record<
  UnitStatus,
  { label: string; badge: string; dot: string }
> = {
  active: {
    label: 'On the Road',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  in_shop: {
    label: 'In Shop',
    badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    dot: 'bg-cyan-600',
  },
  out_of_service: {
    label: 'Out of Service',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
};

export function UnitStatusBadge({
  status,
  size = 'sm',
}: {
  status: UnitStatus;
  size?: 'sm' | 'md';
}) {
  const config = UNIT_STATUS_CONFIG[status];
  return (
    <Badge tone={config.badge} dot={config.dot} size={size}>
      {config.label}
    </Badge>
  );
}

export function unitStatusLabel(status: UnitStatus): string {
  return UNIT_STATUS_CONFIG[status].label;
}

/**
 * How far a unit is through its PM interval. Over 100% means the service is
 * past due, which is shown in red and called out in the caption by the caller.
 */
export function PMProgressBar({
  value,
  className,
}: {
  /** 0–1 or higher; values above 1 render as a full, red bar. */
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, value) * 100;
  const tone =
    pct >= 100 ? 'bg-red-500' : pct >= 85 ? 'bg-amber-500' : 'bg-ltek-600';

  return (
    <div
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-slate-200',
        className,
      )}
    >
      <div
        className={cn('h-full rounded-full transition-[width]', tone)}
        style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
      />
    </div>
  );
}
