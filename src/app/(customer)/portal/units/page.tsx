'use client';

import { AlertTriangle, ChevronRight, Search, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  PortalNoAccount,
  PortalTitle,
  UnitStatusBadge,
} from '@/components/portal/PortalChrome';
import { PortalNav } from '@/components/portal/PortalNav';
import {
  complianceAttentionCount,
  nextComplianceDue,
  usePortalFleet,
} from '@/components/portal/usePortalFleet';
import { EmptyState } from '@/components/shared/Chrome';
import { ComplianceBadge } from '@/components/shared/Domain';
import { Card } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { INSPECTION_TYPE_SHORT, UNIT_TYPE_LABELS } from '@/lib/constants';
import { duePhrase, miles, pluralize, shortDate } from '@/lib/format';
import type { Job } from '@/lib/types';

type UnitTab = 'all' | 'in_shop' | 'attention';

export default function PortalUnitsPage() {
  const portal = usePortalFleet();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<UnitTab>('all');

  if (!portal) return <PortalNoAccount />;

  const { units, complianceByUnit, jobsByUnit, pmByUnit, attention } = portal;

  const needle = query.trim().toLowerCase();

  const inShopCount = units.filter((unit) => unit.status === 'in_shop').length;
  const attentionCount = units.filter(
    (unit) => complianceAttentionCount(complianceByUnit.get(unit.id)) > 0,
  ).length;

  const visible = units
    .filter((unit) => {
      if (tab === 'in_shop') return unit.status === 'in_shop';
      if (tab === 'attention')
        return complianceAttentionCount(complianceByUnit.get(unit.id)) > 0;
      return true;
    })
    .filter((unit) => {
      if (!needle) return true;
      return [
        unit.unitNumber,
        unit.vin,
        unit.make,
        unit.model,
        unit.licensePlate,
        String(unit.year),
      ].some((value) => value.toLowerCase().includes(needle));
    });

  return (
    <div>
      <PortalNav attention={attention.length} />

      <PortalTitle
        title="My units"
        subtitle={`${units.length} ${pluralize(units.length, 'unit')} on your LTEK account`}
      />

      <div className="relative mb-4">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search unit number, VIN, make or plate…"
          className="h-11 w-full rounded-lg bg-white pr-3 pl-9 text-base ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
        />
      </div>

      <Card>
        <Tabs
          className="px-2"
          active={tab}
          onChange={(id) => setTab(id as UnitTab)}
          tabs={[
            { id: 'all', label: 'All units', count: units.length },
            { id: 'in_shop', label: 'In the shop', count: inShopCount },
            {
              id: 'attention',
              label: 'Compliance attention',
              count: attentionCount,
            },
          ]}
        />

        {visible.length === 0 ? (
          <EmptyState
            icon={<Truck className="size-5" />}
            title={
              needle
                ? 'No units match that search'
                : tab === 'in_shop'
                  ? 'None of your units are in the shop'
                  : 'Every certification is in date'
            }
            description={
              needle
                ? 'Try the unit number as your dispatch shows it, or the last few characters of the VIN.'
                : tab === 'in_shop'
                  ? 'Your whole fleet is on the road right now.'
                  : 'Nothing on your fleet needs a booking today.'
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((unit) => {
              const records = complianceByUnit.get(unit.id);
              const next = nextComplianceDue(records);
              const flagged = complianceAttentionCount(records);
              const lastService = lastServiceDate(
                jobsByUnit.get(unit.id),
                pmByUnit.get(unit.id)?.lastServiceAt,
              );

              return (
                <li key={unit.id}>
                  <Link
                    href={`/portal/units/${unit.id}`}
                    className={cn(
                      'flex items-center gap-4 border-l-4 px-4 py-4 transition-colors hover:bg-slate-50 sm:px-5',
                      flagged > 0 && next && duePhrase(next.expiresAt).includes('overdue')
                        ? 'border-l-red-500'
                        : flagged > 0
                          ? 'border-l-amber-400'
                          : 'border-l-transparent',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">
                          Unit {unit.unitNumber}
                        </p>
                        <UnitStatusBadge status={unit.status} />
                        {flagged > 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                            <AlertTriangle className="size-3.5" aria-hidden />
                            {flagged} to action
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-0.5 truncate text-sm text-slate-600">
                        {unit.year} {unit.make} {unit.model} ·{' '}
                        {UNIT_TYPE_LABELS[unit.type]}
                        {unit.type !== 'trailer'
                          ? ` · ${miles(unit.odometer)}`
                          : ''}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="tabular">
                          Last service:{' '}
                          {lastService ? shortDate(lastService) : 'No record'}
                        </span>
                        {next ? (
                          <span className="tabular inline-flex items-center gap-1.5">
                            Next due: {INSPECTION_TYPE_SHORT[next.type]}{' '}
                            {shortDate(next.expiresAt)}
                            <ComplianceBadge
                              expiresAt={next.expiresAt}
                              size="sm"
                            />
                          </span>
                        ) : (
                          <span>No certifications tracked</span>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="size-5 shrink-0 text-slate-300" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

/** Most recent completed visit, falling back to the PM schedule. */
function lastServiceDate(
  jobs: Job[] | undefined,
  pmLastService?: string,
): string | undefined {
  const completed = (jobs ?? [])
    .filter((job) => job.readyAt)
    .sort(
      (a, b) => new Date(b.readyAt!).getTime() - new Date(a.readyAt!).getTime(),
    );
  return completed[0]?.readyAt ?? pmLastService;
}
