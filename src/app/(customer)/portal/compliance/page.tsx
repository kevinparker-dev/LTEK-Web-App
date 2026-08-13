'use client';

import { AlertTriangle, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PortalNav } from '@/components/portal/PortalNav';
import { PortalComplianceItem } from '@/components/portal/PortalComplianceItem';
import {
  PortalFigure,
  PortalNoAccount,
  PortalTitle,
} from '@/components/portal/PortalChrome';
import { usePortalFleet } from '@/components/portal/usePortalFleet';
import { EmptyState } from '@/components/shared/Chrome';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { COMPLIANCE_TYPES, INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { complianceStatus, percent } from '@/lib/format';
import type { ComplianceStatus, InspectionType } from '@/lib/types';

type Filter = 'attention' | 'all' | ComplianceStatus;

export default function PortalCompliancePage() {
  const data = usePortalFleet();
  const [filter, setFilter] = useState<Filter>('attention');
  const [typeFilter, setTypeFilter] = useState<InspectionType | 'all'>('all');

  const rows = useMemo(() => {
    if (!data) return [];

    return data.compliance
      .filter((record) => {
        if (typeFilter !== 'all' && record.type !== typeFilter) return false;
        const status = complianceStatus(record.expiresAt);
        if (filter === 'all') return true;
        if (filter === 'attention') return status !== 'current';
        return status === filter;
      })
      .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  }, [data, filter, typeFilter]);

  if (!data) return <PortalNoAccount />;

  const { fleet, buckets, health, compliance, unitById, approver } = data;

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'attention', label: 'Needs attention', count: buckets.overdue.length + buckets.dueSoon.length },
    { id: 'overdue', label: 'Overdue', count: buckets.overdue.length },
    { id: 'due_soon', label: 'Due soon', count: buckets.dueSoon.length },
    { id: 'current', label: 'Current', count: buckets.current.length },
    { id: 'all', label: 'Everything', count: compliance.length },
  ];

  return (
    <div>
      <PortalNav attention={buckets.overdue.length + buckets.dueSoon.length} />

      <PortalTitle
        title="Compliance"
        subtitle={`Inspection status for every unit at ${fleet.name}`}
      />

      {/* Health summary ------------------------------------------- */}
      <Card
        className={cn(
          'mb-5 border-l-4',
          buckets.overdue.length > 0
            ? 'border-l-red-500'
            : buckets.dueSoon.length > 0
              ? 'border-l-amber-400'
              : 'border-l-emerald-500',
        )}
      >
        <CardBody>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="grid flex-1 grid-cols-2 gap-6 sm:grid-cols-4">
              <PortalFigure
                label="Overdue"
                value={buckets.overdue.length}
                tone={buckets.overdue.length > 0 ? 'danger' : 'success'}
              />
              <PortalFigure
                label="Due within 30 days"
                value={buckets.dueSoon.length}
                tone={buckets.dueSoon.length > 0 ? 'warning' : 'default'}
              />
              <PortalFigure label="Current" value={buckets.current.length} tone="success" />
              <PortalFigure
                label="Fleet compliance"
                value={percent(health)}
                tone={health === 100 ? 'success' : health >= 90 ? 'default' : 'warning'}
              />
            </div>
          </div>

          {buckets.overdue.length > 0 ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-red-50 p-3.5 ring-1 ring-red-200">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold text-red-900">
                  {buckets.overdue.length}{' '}
                  {buckets.overdue.length === 1 ? 'inspection is' : 'inspections are'}{' '}
                  expired
                </p>
                <p className="mt-0.5 text-sm text-red-800">
                  Units with expired certifications can be placed out of service at
                  roadside. Book them in and we will prioritise a bay.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3.5 ring-1 ring-emerald-200">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <p className="text-sm text-emerald-900">
                Every unit in your fleet is currently compliant. We will remind you
                30 days before anything expires.
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Filters --------------------------------------------------- */}
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              'flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors',
              filter === item.id
                ? 'bg-ltek-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50',
            )}
          >
            {item.label}
            <span
              className={cn(
                'tabular rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                filter === item.id ? 'bg-white/20' : 'bg-slate-100 text-slate-600',
              )}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTypeFilter('all')}
          className={cn(
            'h-9 rounded-lg px-3 text-sm font-medium transition-colors',
            typeFilter === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50',
          )}
        >
          All inspections
        </button>
        {COMPLIANCE_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTypeFilter(type)}
            className={cn(
              'h-9 rounded-lg px-3 text-sm font-medium transition-colors',
              typeFilter === type
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50',
            )}
          >
            {INSPECTION_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* List ------------------------------------------------------ */}
      <Card>
        <CardHeader
          title={
            filter === 'attention'
              ? 'Needs your attention'
              : filter === 'all'
                ? 'All certifications'
                : filters.find((f) => f.id === filter)?.label ?? 'Certifications'
          }
          subtitle={`${rows.length} ${rows.length === 1 ? 'item' : 'items'} · soonest first`}
          icon={<ClipboardCheck className="size-4" />}
        />

        {rows.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="size-5" />}
            title="Nothing here"
            description={
              filter === 'attention'
                ? 'No inspections are expired or due within the next 30 days.'
                : 'No certifications match this filter.'
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((record) => {
              const unit = unitById.get(record.unitId);
              if (!unit) return null;
              return (
                <PortalComplianceItem
                  key={record.id}
                  unit={unit}
                  record={record}
                  fleetId={fleet.id}
                  contactId={approver?.id ?? fleet.primaryContactId}
                />
              );
            })}
          </ul>
        )}
      </Card>

      <p className="mt-4 text-sm text-slate-500">
        LTEK tracks DOT, BIT, 90-day and CARB Clean Truck Check dates for every unit
        on your account and reminds you before they expire — so a truck is never
        pulled out of service for paperwork.
      </p>
    </div>
  );
}
