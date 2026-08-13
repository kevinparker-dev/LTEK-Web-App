'use client';

import { AlertTriangle, Clock, Timer, Truck } from 'lucide-react';
import Image from 'next/image';
import { useNow } from '@/lib/useNow';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import {
  COMPLIANCE_STATUS_CONFIG,
  CONDITION_CONFIG,
  INVOICE_STATUS_CONFIG,
  JOB_STATUS_CONFIG,
  PRIORITY_CONFIG,
  WORK_ITEM_STATUS_CONFIG,
} from '@/lib/constants';
import {
  complianceStatus,
  downtimeMinutes,
  faultCode,
  longDuration,
} from '@/lib/format';
import type {
  Attachment,
  ComplianceStatus,
  FaultCodeReading,
  InvoiceStatus,
  ISODate,
  ISODateTime,
  ItemCondition,
  JobPriority,
  JobStatus,
  Unit,
  WorkItemStatus,
} from '@/lib/types';

/* ------------------------------------------------------------------ */
/* Status pills                                                        */
/* ------------------------------------------------------------------ */

export function JobStatusBadge({
  status,
  size = 'md',
}: {
  status: JobStatus;
  size?: 'sm' | 'md';
}) {
  const config = JOB_STATUS_CONFIG[status];
  return (
    <Badge tone={config.badge} dot={config.dot} size={size}>
      {config.label}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: JobPriority }) {
  if (priority === 'normal') return null;
  const config = PRIORITY_CONFIG[priority];
  return (
    <Badge tone={config.badge} size="sm">
      {priority === 'emergency' ? (
        <AlertTriangle className="size-3" aria-hidden />
      ) : null}
      {config.label}
    </Badge>
  );
}

export function ConditionPill({
  condition,
  size = 'md',
}: {
  condition: ItemCondition;
  size?: 'sm' | 'md';
}) {
  const config = CONDITION_CONFIG[condition];
  return (
    <Badge tone={config.badge} dot={config.dot} size={size}>
      {config.label}
    </Badge>
  );
}

export function ComplianceBadge({
  expiresAt,
  size = 'md',
}: {
  expiresAt: ISODate;
  size?: 'sm' | 'md';
}) {
  const status: ComplianceStatus = complianceStatus(expiresAt);
  const config = COMPLIANCE_STATUS_CONFIG[status];
  return (
    <Badge tone={config.badge} dot={config.dot} size={size}>
      {config.label}
    </Badge>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const config = INVOICE_STATUS_CONFIG[status];
  return (
    <Badge tone={config.badge} dot={config.dot} size="sm">
      {config.label}
    </Badge>
  );
}

export function WorkItemStatusBadge({ status }: { status: WorkItemStatus }) {
  const config = WORK_ITEM_STATUS_CONFIG[status];
  return (
    <Badge tone={config.badge} dot={config.dot} size="sm">
      {config.label}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Downtime & SLA                                                      */
/* ------------------------------------------------------------------ */

/**
 * Live downtime counter. Ticks once a minute while the job is still open,
 * and freezes once the truck is ready.
 */
export function DowntimeClock({
  checkedInAt,
  readyAt,
  promisedAt,
  className,
  showIcon = true,
}: {
  checkedInAt?: ISODateTime;
  readyAt?: ISODateTime;
  promisedAt?: ISODateTime;
  className?: string;
  showIcon?: boolean;
}) {
  // Ticks once a minute while the job is open; frozen once the truck is ready.
  const now = useNow(readyAt ? 0 : 60_000);

  const minutes = downtimeMinutes(
    checkedInAt,
    readyAt,
    now === 0 ? undefined : new Date(now),
  );
  if (minutes === null) return null;

  const overdue =
    !readyAt && promisedAt && now !== 0
      ? new Date(promisedAt).getTime() < now
      : false;

  return (
    <span
      className={cn(
        'tabular inline-flex items-center gap-1 text-xs font-medium',
        overdue ? 'text-red-600' : readyAt ? 'text-slate-500' : 'text-slate-600',
        className,
      )}
      title={overdue ? 'Past the promised time' : 'Time since check-in'}
    >
      {showIcon ? <Clock className="size-3.5" aria-hidden /> : null}
      {longDuration(minutes)}
    </span>
  );
}

/** Diagnostic timer against LTEK's 60-minute promise. */
export function DiagnosticSLA({
  minutes,
  targetMinutes,
}: {
  minutes: number;
  targetMinutes: number;
}) {
  const within = minutes <= targetMinutes;
  return (
    <Badge
      tone={
        within
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
          : 'bg-amber-50 text-amber-800 ring-amber-200'
      }
      size="sm"
    >
      <Timer className="size-3" aria-hidden />
      {minutes} min {within ? '· within target' : `· over ${targetMinutes} min`}
    </Badge>
  );
}

/* ------------------------------------------------------------------ */
/* Domain references                                                   */
/* ------------------------------------------------------------------ */

export function UnitRef({
  unit,
  className,
  showSpec = true,
}: {
  unit: Unit;
  className?: string;
  showSpec?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Truck className="size-4 shrink-0 text-slate-400" aria-hidden />
      <span className="min-w-0">
        <span className="font-semibold text-slate-900">
          Unit {unit.unitNumber}
        </span>
        {showSpec ? (
          <span className="ml-2 truncate text-slate-500">
            {unit.year} {unit.make} {unit.model}
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function FaultCodeChip({
  reading,
}: {
  reading: Pick<FaultCodeReading, 'spn' | 'fmi' | 'state' | 'severity'>;
}) {
  const tone =
    reading.severity === 'critical'
      ? 'bg-red-50 text-red-700 ring-red-200'
      : reading.severity === 'warning'
        ? 'bg-amber-50 text-amber-800 ring-amber-200'
        : 'bg-slate-100 text-slate-700 ring-slate-200';

  return (
    <span
      className={cn(
        'tabular inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs font-medium ring-1 ring-inset',
        tone,
      )}
    >
      {faultCode(reading.spn, reading.fmi)}
      {reading.state === 'active' ? (
        <span className="rounded bg-white/70 px-1 text-[10px] tracking-wide uppercase">
          active
        </span>
      ) : null}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Evidence photos                                                     */
/* ------------------------------------------------------------------ */

export function PhotoGrid({
  attachments,
  onSelect,
  size = 'md',
}: {
  attachments: Attachment[];
  onSelect?: (attachment: Attachment) => void;
  size?: 'sm' | 'md' | 'lg';
}) {
  if (attachments.length === 0) return null;

  const dimension =
    size === 'sm' ? 'h-16 w-20' : size === 'lg' ? 'h-40 w-full' : 'h-24 w-32';

  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((attachment) => (
        <button
          key={attachment.id}
          type="button"
          onClick={onSelect ? () => onSelect(attachment) : undefined}
          className={cn(
            'group relative overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200',
            dimension,
            onSelect && 'cursor-zoom-in',
          )}
        >
          <Image
            src={attachment.url}
            alt={attachment.caption ?? 'Inspection photo'}
            fill
            sizes="160px"
            className="object-cover transition-transform group-hover:scale-105"
          />
          {attachment.caption ? (
            <span className="absolute inset-x-0 bottom-0 truncate bg-slate-900/70 px-1.5 py-0.5 text-[10px] text-white">
              {attachment.caption}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
