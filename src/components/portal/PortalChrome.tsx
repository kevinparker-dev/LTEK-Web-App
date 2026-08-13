'use client';

import { Building2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { UnitStatus } from '@/lib/types';

/** Page heading for customer screens — bigger and calmer than the shop's. */
export function PortalTitle({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-base text-slate-600">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Shown when the demo dataset has no account behind the portal. */
export function PortalNoAccount() {
  return (
    <Card>
      <EmptyState
        icon={<Building2 className="size-5" />}
        title="No fleet account is linked to this login"
        description="Call LTEK Diagnostics on (619) 848-0459 and we will connect your units to the portal."
      />
    </Card>
  );
}

/**
 * Unit status in the customer's language. `UnitStatus` has no entry in
 * lib/constants, so the portal defines its own wording here.
 */
const UNIT_STATUS_CONFIG: Record<
  UnitStatus,
  { label: string; badge: string; dot: string }
> = {
  active: {
    label: 'On the road',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  in_shop: {
    label: 'In the shop',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  out_of_service: {
    label: 'Out of service',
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

/** Small labelled figure used across the portal summary strips. */
export function PortalFigure({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  tone?: 'default' | 'danger' | 'warning' | 'success';
}) {
  return (
    <div className="min-w-0">
      <p
        className={cn(
          'tabular text-2xl font-semibold',
          tone === 'danger'
            ? 'text-red-700'
            : tone === 'warning'
              ? 'text-amber-700'
              : tone === 'success'
                ? 'text-emerald-700'
                : 'text-slate-900',
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 text-sm text-slate-500">{label}</p>
    </div>
  );
}
