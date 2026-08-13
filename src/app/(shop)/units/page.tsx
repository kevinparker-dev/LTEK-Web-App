'use client';

import { AlertTriangle, Search, Truck, Warehouse, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { UnitStatusBadge } from '@/components/units/UnitBits';
import { EmptyState, PageHeader, StatTile } from '@/components/shared/Chrome';
import { ComplianceBadge } from '@/components/shared/Domain';
import { Card } from '@/components/ui/Card';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { INSPECTION_TYPE_SHORT, UNIT_TYPE_LABELS } from '@/lib/constants';
import {
  complianceStatus,
  duePhrase,
  engineHours,
  miles,
  number,
} from '@/lib/format';
import { indexById, useDemo } from '@/lib/store';
import type { ComplianceRecord, ID, UnitStatus, UnitType } from '@/lib/types';

export default function UnitsPage() {
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const compliance = useDemo((s) => s.compliance);

  const router = useRouter();

  const [query, setQuery] = useState('');
  const [fleetFilter, setFleetFilter] = useState<'all' | ID>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | UnitType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UnitStatus>('all');

  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  /** Soonest-expiring compliance record per unit — the one that matters. */
  const nextDueByUnit = useMemo(() => {
    const map = new Map<ID, ComplianceRecord>();
    compliance.forEach((record) => {
      const current = map.get(record.unitId);
      if (
        !current ||
        new Date(record.expiresAt).getTime() <
          new Date(current.expiresAt).getTime()
      ) {
        map.set(record.unitId, record);
      }
    });
    return map;
  }, [compliance]);

  const overdueUnitIds = useMemo(() => {
    const ids = new Set<ID>();
    compliance.forEach((record) => {
      if (complianceStatus(record.expiresAt) === 'overdue')
        ids.add(record.unitId);
    });
    return ids;
  }, [compliance]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return units
      .filter((unit) =>
        fleetFilter === 'all' ? true : unit.fleetId === fleetFilter,
      )
      .filter((unit) => (typeFilter === 'all' ? true : unit.type === typeFilter))
      .filter((unit) =>
        statusFilter === 'all' ? true : unit.status === statusFilter,
      )
      .filter((unit) => {
        if (!needle) return true;
        return [unit.unitNumber, unit.vin, unit.make, unit.model]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        const fleetCompare = (fleetIndex.get(a.fleetId)?.name ?? '').localeCompare(
          fleetIndex.get(b.fleetId)?.name ?? '',
        );
        if (fleetCompare !== 0) return fleetCompare;
        return a.unitNumber.localeCompare(b.unitNumber, undefined, {
          numeric: true,
        });
      });
  }, [units, query, fleetFilter, typeFilter, statusFilter, fleetIndex]);

  const totals = useMemo(
    () => ({
      inShop: units.filter((unit) => unit.status === 'in_shop').length,
      outOfService: units.filter((unit) => unit.status === 'out_of_service')
        .length,
      overdue: units.filter((unit) => overdueUnitIds.has(unit.id)).length,
    }),
    [units, overdueUnitIds],
  );

  const filtersActive =
    query !== '' ||
    fleetFilter !== 'all' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all';

  function clearFilters() {
    setQuery('');
    setFleetFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
  }

  return (
    <div>
      <PageHeader
        title="Equipment"
        subtitle={`${number(units.length)} units under management across ${fleets.length} accounts`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total units"
          value={number(units.length)}
          hint={`${units.filter((u) => u.type === 'tractor').length} tractors · ${units.filter((u) => u.type === 'trailer').length} trailers`}
          icon={<Truck className="size-4" />}
        />
        <StatTile
          label="In shop now"
          value={totals.inShop}
          hint="Currently on an open repair order"
          icon={<Warehouse className="size-4" />}
        />
        <StatTile
          label="Out of service"
          value={totals.outOfService}
          hint="Not available for dispatch"
          icon={<AlertTriangle className="size-4" />}
          tone={totals.outOfService > 0 ? 'danger' : 'success'}
        />
        <StatTile
          label="Overdue compliance"
          value={totals.overdue}
          hint="Units with at least one expired inspection"
          icon={<AlertTriangle className="size-4" />}
          tone={totals.overdue > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Filters ---------------------------------------------------- */}
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Unit number, VIN, make, model…"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <select
          value={fleetFilter}
          onChange={(event) => setFleetFilter(event.target.value)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All fleets</option>
          {fleets.map((fleet) => (
            <option key={fleet.id} value={fleet.id}>
              {fleet.name}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(event) =>
            setTypeFilter(event.target.value as typeof typeFilter)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All equipment types</option>
          <option value="tractor">{UNIT_TYPE_LABELS.tractor}</option>
          <option value="straight_truck">
            {UNIT_TYPE_LABELS.straight_truck}
          </option>
          <option value="trailer">{UNIT_TYPE_LABELS.trailer}</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as typeof statusFilter)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">Any status</option>
          <option value="active">On the road</option>
          <option value="in_shop">In shop</option>
          <option value="out_of_service">Out of service</option>
        </select>

        {filtersActive ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-4" />
            Clear
          </button>
        ) : null}
      </div>

      <Card>
        {visible.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" />}
            title="No units match these filters"
            description="Try a different unit number or VIN, or widen the filters."
          />
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-2.5">
              <p className="text-xs text-slate-500">
                Showing {number(visible.length)} of {number(units.length)} units
              </p>
            </div>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Unit</Th>
                  <Th>Fleet</Th>
                  <Th>Type</Th>
                  <Th>Year / Make / Model</Th>
                  <Th>Engine</Th>
                  <Th align="right">Odometer</Th>
                  <Th align="right">Engine hours</Th>
                  <Th>Status</Th>
                  <Th>Next compliance due</Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((unit) => {
                  const fleet = fleetIndex.get(unit.fleetId);
                  const nextDue = nextDueByUnit.get(unit.id);
                  return (
                    <Tr
                      key={unit.id}
                      onClick={() => router.push(`/units/${unit.id}`)}
                    >
                      <Td>
                        <Link
                          href={`/units/${unit.id}`}
                          className="font-semibold text-slate-900 hover:text-ltek-700"
                          onClick={(event) => event.stopPropagation()}
                        >
                          Unit {unit.unitNumber}
                        </Link>
                        <p className="font-mono text-xs text-slate-400">
                          {unit.vin}
                        </p>
                      </Td>
                      <Td>
                        {fleet ? (
                          <Link
                            href={`/fleets/${fleet.id}`}
                            className="text-slate-700 hover:text-ltek-700"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {fleet.name}
                          </Link>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </Td>
                      <Td className="text-slate-600">
                        {UNIT_TYPE_LABELS[unit.type]}
                      </Td>
                      <Td className="text-slate-600">
                        {unit.year} {unit.make} {unit.model}
                      </Td>
                      <Td className="text-slate-600">
                        {unit.engine
                          ? `${unit.engine.make} ${unit.engine.model}`
                          : '—'}
                      </Td>
                      <Td align="right" className="tabular">
                        {unit.odometer > 0 ? (
                          miles(unit.odometer)
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </Td>
                      <Td align="right" className="tabular">
                        {unit.engine ? (
                          engineHours(unit.engine.hours)
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </Td>
                      <Td>
                        <UnitStatusBadge status={unit.status} />
                      </Td>
                      <Td>
                        {nextDue ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <ComplianceBadge
                              expiresAt={nextDue.expiresAt}
                              size="sm"
                            />
                            <span className="text-xs text-slate-500">
                              {INSPECTION_TYPE_SHORT[nextDue.type]} ·{' '}
                              {duePhrase(nextDue.expiresAt)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            No records on file
                          </span>
                        )}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </>
        )}
      </Card>
    </div>
  );
}
