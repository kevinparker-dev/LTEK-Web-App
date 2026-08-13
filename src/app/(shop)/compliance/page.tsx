'use client';

import {
  AlertTriangle,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardCheck,
  Search,
  Send,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BulkReminderModal,
  type BulkGroup,
} from '@/components/compliance/BulkReminderModal';
import { ComplianceDetailModal } from '@/components/compliance/ComplianceDetailModal';
import {
  ComplianceMatrix,
  type CellSelection,
  type MatrixCell,
  type MatrixGroup,
  type MatrixRow,
} from '@/components/compliance/ComplianceMatrix';
import { EmptyState, PageHeader, StatTile } from '@/components/shared/Chrome';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import {
  COMPLIANCE_DUE_SOON_DAYS,
  COMPLIANCE_TYPES,
  INSPECTION_TYPE_LABELS,
} from '@/lib/constants';
import { complianceStatus, percent, pluralize } from '@/lib/format';
import { complianceBuckets, complianceHealth, daysToExpiry } from '@/lib/metrics';
import { useDemo } from '@/lib/store';
import type {
  ComplianceRecord,
  ComplianceStatus,
  ID,
  InspectionType,
} from '@/lib/types';

type StatusFilter = 'all' | ComplianceStatus;
type TypeFilter = 'all' | InspectionType;

/** A matrix cell that actually carries a certification record. */
interface TrackedCell extends MatrixCell {
  record: ComplianceRecord;
  status: ComplianceStatus;
  days: number;
}

export default function CompliancePage() {
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const compliance = useDemo((s) => s.compliance);
  const contacts = useDemo((s) => s.contacts);
  const threads = useDemo((s) => s.threads);

  const [query, setQuery] = useState('');
  const [fleetFilter, setFleetFilter] = useState<'all' | ID>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [collapsed, setCollapsed] = useState<ReadonlySet<ID>>(new Set<ID>());
  const [selection, setSelection] = useState<CellSelection | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  /* Shop-wide numbers — always the full picture, never the filtered one. */
  const buckets = useMemo(() => complianceBuckets(compliance), [compliance]);
  const health = useMemo(() => complianceHealth(compliance), [compliance]);

  const recordByKey = useMemo(() => {
    const map = new Map<string, ComplianceRecord>();
    compliance.forEach((record) => {
      map.set(`${record.unitId}|${record.type}`, record);
    });
    return map;
  }, [compliance]);

  const fleetHealth = useMemo(() => {
    const byFleet = new Map<ID, ComplianceRecord[]>();
    const fleetOfUnit = new Map<ID, ID>(
      units.map((unit) => [unit.id, unit.fleetId]),
    );
    compliance.forEach((record) => {
      const fleetId = fleetOfUnit.get(record.unitId);
      if (!fleetId) return;
      const list = byFleet.get(fleetId);
      if (list) list.push(record);
      else byFleet.set(fleetId, [record]);
    });
    return new Map(
      [...byFleet.entries()].map(([fleetId, records]) => [
        fleetId,
        complianceHealth(records),
      ]),
    );
  }, [compliance, units]);

  const contactByFleet = useMemo(() => {
    const map = new Map<ID, (typeof contacts)[number]>();
    fleets.forEach((fleet) => {
      const primary =
        contacts.find((c) => c.id === fleet.primaryContactId) ??
        contacts.find((c) => c.fleetId === fleet.id);
      if (primary) map.set(fleet.id, primary);
    });
    return map;
  }, [contacts, fleets]);

  const threadByFleet = useMemo(() => {
    const map = new Map<ID, ID>();
    threads.forEach((thread) => {
      if (!map.has(thread.fleetId)) map.set(thread.fleetId, thread.id);
    });
    return map;
  }, [threads]);

  const visibleTypes = useMemo<InspectionType[]>(
    () => (typeFilter === 'all' ? COMPLIANCE_TYPES : [typeFilter]),
    [typeFilter],
  );

  /* Matrix ------------------------------------------------------------ */

  const groups = useMemo<MatrixGroup[]>(() => {
    const needle = query.trim().toLowerCase();
    const rowsByFleet = new Map<ID, MatrixRow[]>();

    units.forEach((unit) => {
      if (fleetFilter !== 'all' && unit.fleetId !== fleetFilter) return;

      if (needle) {
        const haystack = [
          unit.unitNumber,
          unit.vin,
          unit.make,
          unit.model,
          unit.licensePlate,
          String(unit.year),
        ];
        if (!haystack.some((value) => value.toLowerCase().includes(needle)))
          return;
      }

      const cells: MatrixCell[] = visibleTypes.map((type) => {
        const record = recordByKey.get(`${unit.id}|${type}`);
        if (!record) return { type };
        return {
          type,
          record,
          status: complianceStatus(record.expiresAt),
          days: daysToExpiry(record),
        };
      });

      const tracked = cells.filter(
        (cell): cell is TrackedCell => cell.record !== undefined,
      );
      if (tracked.length === 0) return;

      if (
        statusFilter !== 'all' &&
        !tracked.some((cell) => cell.status === statusFilter)
      )
        return;

      const row: MatrixRow = {
        unit,
        cells,
        worstDays: Math.min(...tracked.map((cell) => cell.days)),
        overdue: tracked.filter((cell) => cell.status === 'overdue').length,
        dueSoon: tracked.filter((cell) => cell.status === 'due_soon').length,
      };

      const list = rowsByFleet.get(unit.fleetId);
      if (list) list.push(row);
      else rowsByFleet.set(unit.fleetId, [row]);
    });

    return fleets
      .map((fleet) => {
        const rows = (rowsByFleet.get(fleet.id) ?? []).sort(
          (a, b) => a.worstDays - b.worstDays,
        );
        return {
          fleet,
          rows,
          overdue: rows.reduce((sum, row) => sum + row.overdue, 0),
          dueSoon: rows.reduce((sum, row) => sum + row.dueSoon, 0),
          health: fleetHealth.get(fleet.id) ?? 100,
        };
      })
      .filter((group) => group.rows.length > 0)
      .sort((a, b) => {
        if (b.overdue !== a.overdue) return b.overdue - a.overdue;
        const aWorst = a.rows[0]?.worstDays ?? Infinity;
        const bWorst = b.rows[0]?.worstDays ?? Infinity;
        return aWorst - bWorst;
      });
  }, [
    fleetFilter,
    fleetHealth,
    fleets,
    query,
    recordByKey,
    statusFilter,
    units,
    visibleTypes,
  ]);

  const shownRows = groups.reduce((sum, group) => sum + group.rows.length, 0);

  /* Bulk reminders ---------------------------------------------------- */

  const bulkGroups = useMemo<BulkGroup[]>(() => {
    const unitById = new Map(units.map((unit) => [unit.id, unit]));
    const byFleet = new Map<ID, BulkGroup>();

    buckets.overdue.forEach((record) => {
      const unit = unitById.get(record.unitId);
      if (!unit) return;
      const fleet = fleets.find((f) => f.id === unit.fleetId);
      if (!fleet) return;

      const existing = byFleet.get(fleet.id);
      if (existing) {
        existing.items.push({ unit, record });
        return;
      }
      byFleet.set(fleet.id, {
        fleet,
        contact: contactByFleet.get(fleet.id),
        threadId: threadByFleet.get(fleet.id),
        items: [{ unit, record }],
      });
    });

    return [...byFleet.values()].sort((a, b) => b.items.length - a.items.length);
  }, [buckets.overdue, contactByFleet, fleets, threadByFleet, units]);

  /* ------------------------------------------------------------------ */

  const filtersActive =
    query !== '' ||
    fleetFilter !== 'all' ||
    statusFilter !== 'all' ||
    typeFilter !== 'all';

  const allCollapsed = groups.length > 0 && collapsed.size >= groups.length;

  function toggleFleet(fleetId: ID) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(fleetId)) next.delete(fleetId);
      else next.add(fleetId);
      return next;
    });
  }

  function toggleAll() {
    setCollapsed(
      allCollapsed ? new Set<ID>() : new Set(groups.map((g) => g.fleet.id)),
    );
  }

  function clearFilters() {
    setQuery('');
    setFleetFilter('all');
    setStatusFilter('all');
    setTypeFilter('all');
  }

  return (
    <div>
      <PageHeader
        title="Compliance Center"
        subtitle="Every DOT, BIT, 90-day and CARB certification across every unit LTEK touches — the ones about to put a truck out of service come first."
        actions={
          <Button
            variant={buckets.overdue.length > 0 ? 'danger' : 'secondary'}
            icon={<Send className="size-4" />}
            disabled={buckets.overdue.length === 0}
            onClick={() => setBulkOpen(true)}
          >
            Send all reminders
            {buckets.overdue.length > 0 ? ` (${bulkGroups.length})` : ''}
          </Button>
        }
      />

      {/* Metrics ---------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Overdue"
          value={buckets.overdue.length}
          hint={
            buckets.overdue.length > 0
              ? `${bulkGroups.length} ${pluralize(bulkGroups.length, 'fleet')} affected · out-of-service risk`
              : 'No unit is running expired'
          }
          icon={<AlertTriangle className="size-4" />}
          tone={buckets.overdue.length > 0 ? 'danger' : 'success'}
          onClick={() => setStatusFilter('overdue')}
        />
        <StatTile
          label={`Due within ${COMPLIANCE_DUE_SOON_DAYS} days`}
          value={buckets.dueSoon.length}
          hint="Book these before they lapse"
          icon={<Timer className="size-4" />}
          tone={buckets.dueSoon.length > 0 ? 'warning' : 'success'}
          onClick={() => setStatusFilter('due_soon')}
        />
        <StatTile
          label="Current"
          value={buckets.current.length}
          hint={`${compliance.length} certifications tracked`}
          icon={<ShieldCheck className="size-4" />}
          onClick={() => setStatusFilter('current')}
        />
        <StatTile
          label="Compliance health"
          value={percent(health)}
          hint="Share of certifications still in date"
          icon={<ClipboardCheck className="size-4" />}
          tone={health >= 95 ? 'success' : health >= 80 ? 'warning' : 'danger'}
          onClick={() => setStatusFilter('all')}
        />
      </div>

      {/* Filters ---------------------------------------------------- */}
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Unit number, VIN, make, plate…"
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
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">Any status</option>
          <option value="overdue">Overdue only</option>
          <option value="due_soon">Due soon only</option>
          <option value="current">Current only</option>
        </select>

        <select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All inspection types</option>
          {COMPLIANCE_TYPES.map((type) => (
            <option key={type} value={type}>
              {INSPECTION_TYPE_LABELS[type]}
            </option>
          ))}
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

        {groups.length > 0 ? (
          <button
            type="button"
            onClick={toggleAll}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            {allCollapsed ? (
              <ChevronsUpDown className="size-4" />
            ) : (
              <ChevronsDownUp className="size-4" />
            )}
            {allCollapsed ? 'Expand all' : 'Collapse all'}
          </button>
        ) : null}
      </div>

      {/* Matrix ----------------------------------------------------- */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">{shownRows}</span>{' '}
            {pluralize(shownRows, 'unit')} in{' '}
            <span className="font-semibold text-slate-900">
              {groups.length}
            </span>{' '}
            {pluralize(groups.length, 'fleet')} · most urgent first
          </p>
          <p className="text-xs text-slate-400">
            Select any cell for the certificate, history and next step
          </p>
        </div>

        {groups.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="size-5" />}
            title={
              filtersActive
                ? 'No units match these filters'
                : 'No compliance records yet'
            }
            description={
              filtersActive
                ? 'Try widening the status or inspection type, or clear the search.'
                : 'Completing a DOT, BIT, 90-day or CARB inspection creates a record here automatically.'
            }
            action={
              filtersActive ? (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ComplianceMatrix
            groups={groups}
            types={visibleTypes}
            collapsed={collapsed}
            onToggleFleet={toggleFleet}
            onSelectCell={setSelection}
          />
        )}
      </Card>

      {/* Legend ------------------------------------------------------ */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
        <LegendSwatch className="bg-red-100 ring-red-300" label="Overdue — unit can be placed out of service" />
        <LegendSwatch
          className="bg-amber-50 ring-amber-200"
          label={`Due soon — expires within ${COMPLIANCE_DUE_SOON_DAYS} days`}
        />
        <LegendSwatch className="bg-white ring-slate-200" label="Current" />
        <span className="text-slate-400">
          — means the inspection does not apply to that unit type
        </span>
      </div>

      {selection ? (
        <ComplianceDetailModal
          key={`${selection.unit.id}-${selection.record.type}`}
          selection={selection}
          contact={contactByFleet.get(selection.fleet.id)}
          threadId={threadByFleet.get(selection.fleet.id)}
          onClose={() => setSelection(null)}
        />
      ) : null}

      {bulkOpen ? (
        <BulkReminderModal
          groups={bulkGroups}
          onClose={() => setBulkOpen(false)}
        />
      ) : null}
    </div>
  );
}

function LegendSwatch({
  className,
  label,
}: {
  className: string;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn('size-3 rounded ring-1 ring-inset', className)}
        aria-hidden
      />
      {label}
    </span>
  );
}
