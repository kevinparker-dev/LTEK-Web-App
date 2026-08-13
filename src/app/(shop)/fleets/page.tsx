'use client';

import {
  AlertTriangle,
  Building2,
  DollarSign,
  Search,
  Truck,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AccountTypeBadge,
  ComplianceHealthBar,
} from '@/components/fleets/FleetBits';
import { Avatar, EmptyState, PageHeader, StatTile } from '@/components/shared/Chrome';
import { Card } from '@/components/ui/Card';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { BILLING_TERMS_LABELS } from '@/lib/constants';
import { complianceStatus, money, moneyCompact, number } from '@/lib/format';
import { complianceHealth, openJobs } from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';
import type { AccountType, ComplianceRecord, Fleet } from '@/lib/types';

type SortKey = 'name' | 'units' | 'balance' | 'openJobs';

interface FleetRow {
  fleet: Fleet;
  units: number;
  openJobs: number;
  balance: number;
  health: number;
  complianceRecords: number;
  overdueRecords: number;
  advisorName: string;
  advisorInitials: string;
}

export default function FleetsPage() {
  const fleets = useDemo((s) => s.fleets);
  const units = useDemo((s) => s.units);
  const jobs = useDemo((s) => s.jobs);
  const invoices = useDemo((s) => s.invoices);
  const compliance = useDemo((s) => s.compliance);
  const staff = useDemo((s) => s.staff);

  const router = useRouter();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | AccountType>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');

  const staffIndex = useMemo(() => indexById(staff), [staff]);

  /** Every compliance record, grouped by the fleet that owns the unit. */
  const complianceByFleet = useMemo(() => {
    const unitFleet = new Map(units.map((unit) => [unit.id, unit.fleetId]));
    const map = new Map<string, ComplianceRecord[]>();
    compliance.forEach((record) => {
      const fleetId = unitFleet.get(record.unitId);
      if (!fleetId) return;
      const list = map.get(fleetId);
      if (list) list.push(record);
      else map.set(fleetId, [record]);
    });
    return map;
  }, [compliance, units]);

  const rows = useMemo<FleetRow[]>(() => {
    const unitCounts = new Map<string, number>();
    units.forEach((unit) =>
      unitCounts.set(unit.fleetId, (unitCounts.get(unit.fleetId) ?? 0) + 1),
    );

    const openCounts = new Map<string, number>();
    openJobs(jobs).forEach((job) =>
      openCounts.set(job.fleetId, (openCounts.get(job.fleetId) ?? 0) + 1),
    );

    const balances = new Map<string, number>();
    invoices
      .filter((inv) => inv.status !== 'paid' && inv.status !== 'void')
      .forEach((inv) =>
        balances.set(inv.fleetId, (balances.get(inv.fleetId) ?? 0) + inv.balance),
      );

    return fleets.map((fleet) => {
      const advisor = staffIndex.get(fleet.assignedAdvisorId);
      const records = complianceByFleet.get(fleet.id) ?? [];
      return {
        fleet,
        units: unitCounts.get(fleet.id) ?? 0,
        openJobs: openCounts.get(fleet.id) ?? 0,
        balance: Math.round((balances.get(fleet.id) ?? 0) * 100) / 100,
        health: complianceHealth(records),
        complianceRecords: records.length,
        overdueRecords: records.filter(
          (record) => complianceStatus(record.expiresAt) === 'overdue',
        ).length,
        advisorName: advisor?.name ?? 'Unassigned',
        advisorInitials: advisor?.initials ?? '—',
      };
    });
  }, [fleets, units, jobs, invoices, staffIndex, complianceByFleet]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows
      .filter((row) =>
        typeFilter === 'all' ? true : row.fleet.type === typeFilter,
      )
      .filter((row) =>
        needle ? row.fleet.name.toLowerCase().includes(needle) : true,
      )
      .sort((a, b) => {
        if (sortKey === 'units') return b.units - a.units;
        if (sortKey === 'balance') return b.balance - a.balance;
        if (sortKey === 'openJobs') return b.openJobs - a.openJobs;
        return a.fleet.name.localeCompare(b.fleet.name);
      });
  }, [rows, query, typeFilter, sortKey]);

  const totals = useMemo(
    () => ({
      units: rows.reduce((sum, row) => sum + row.units, 0),
      balance: rows.reduce((sum, row) => sum + row.balance, 0),
      withOverdue: rows.filter((row) => row.overdueRecords > 0).length,
      ownerOperators: rows.filter((row) => row.fleet.type === 'owner_operator')
        .length,
    }),
    [rows],
  );

  const filtersActive = query !== '' || typeFilter !== 'all';

  return (
    <div>
      <PageHeader
        title="Fleets & Accounts"
        subtitle={`${rows.length} accounts under management · ${totals.ownerOperators} owner-operators`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Accounts"
          value={rows.length}
          hint={`${rows.length - totals.ownerOperators} fleets · ${totals.ownerOperators} owner-operators`}
          icon={<Building2 className="size-4" />}
        />
        <StatTile
          label="Units managed"
          value={number(totals.units)}
          hint="Tractors, straight trucks and trailers"
          icon={<Truck className="size-4" />}
        />
        <StatTile
          label="Outstanding balance"
          value={moneyCompact(totals.balance)}
          hint="Unpaid, non-void invoices"
          icon={<DollarSign className="size-4" />}
          tone={totals.balance > 0 ? 'warning' : 'success'}
        />
        <StatTile
          label="Fleets with overdue compliance"
          value={totals.withOverdue}
          hint="At least one expired inspection"
          icon={<AlertTriangle className="size-4" />}
          tone={totals.withOverdue > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Filters ---------------------------------------------------- */}
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search account name…"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(event) =>
            setTypeFilter(event.target.value as typeof typeFilter)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All account types</option>
          <option value="fleet">Fleets only</option>
          <option value="owner_operator">Owner-operators only</option>
        </select>

        <select
          value={sortKey}
          onChange={(event) => setSortKey(event.target.value as SortKey)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="name">Sort: name (A–Z)</option>
          <option value="units">Sort: most units</option>
          <option value="balance">Sort: highest balance</option>
          <option value="openJobs">Sort: most open jobs</option>
        </select>

        {filtersActive ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
            }}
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
            title="No accounts match these filters"
            description="Try a different name or widen the account type filter."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Account</Th>
                <Th align="right">Units</Th>
                <Th align="right">Open jobs</Th>
                <Th align="right">Balance</Th>
                <Th>Terms</Th>
                <Th>Advisor</Th>
                <Th align="right">Compliance health</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <Tr
                  key={row.fleet.id}
                  onClick={() => router.push(`/fleets/${row.fleet.id}`)}
                >
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/fleets/${row.fleet.id}`}
                        className="font-semibold text-slate-900 hover:text-ltek-700"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {row.fleet.name}
                      </Link>
                      {row.fleet.type === 'owner_operator' ? (
                        <AccountTypeBadge type={row.fleet.type} />
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {row.fleet.dotNumber ? `DOT ${row.fleet.dotNumber}` : 'No DOT#'}
                      {' · '}
                      {row.fleet.address.city}, {row.fleet.address.state}
                    </p>
                  </Td>
                  <Td align="right" className="tabular font-medium">
                    {row.units}
                  </Td>
                  <Td align="right" className="tabular">
                    {row.openJobs > 0 ? (
                      <span className="font-medium text-slate-900">
                        {row.openJobs}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </Td>
                  <Td align="right" className="tabular font-medium">
                    {row.balance > 0 ? (
                      money(row.balance)
                    ) : (
                      <span className="font-normal text-slate-400">—</span>
                    )}
                  </Td>
                  <Td className="text-slate-600">
                    {BILLING_TERMS_LABELS[row.fleet.billing.terms]}
                    {row.fleet.billing.consolidatedMonthly ? (
                      <span className="block text-xs text-slate-400">
                        Consolidated monthly
                      </span>
                    ) : null}
                  </Td>
                  <Td>
                    <span className="flex items-center gap-2">
                      <Avatar initials={row.advisorInitials} size="sm" />
                      <span className="text-slate-700">{row.advisorName}</span>
                    </span>
                  </Td>
                  <Td align="right">
                    <ComplianceHealthBar
                      value={row.health}
                      records={row.complianceRecords}
                    />
                    <p className="mt-0.5 text-xs text-slate-400">
                      {row.overdueRecords > 0
                        ? `${row.overdueRecords} overdue`
                        : 'All current'}
                    </p>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
