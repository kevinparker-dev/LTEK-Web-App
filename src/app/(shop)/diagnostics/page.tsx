'use client';

import {
  ArrowRight,
  Search,
  Stethoscope,
  Wrench,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState, PageHeader, SectionTitle, StatTile } from '@/components/shared/Chrome';
import { FaultCodeChip } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { FAULT_CODE_CATALOG, type FaultCodeCatalogEntry } from '@/data';
import { faultCode, pluralize } from '@/lib/format';
import { faultFrequency } from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';
import type { FaultSeverity } from '@/lib/types';

const SEVERITY_CONFIG: Record<
  FaultSeverity,
  { label: string; badge: string; dot: string }
> = {
  critical: {
    label: 'Critical',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    dot: 'bg-red-500',
  },
  warning: {
    label: 'Warning',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
  },
  info: {
    label: 'Info',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    dot: 'bg-slate-400',
  },
};

const SYSTEM_LABELS: Record<FaultCodeCatalogEntry['system'], string> = {
  aftertreatment: 'Aftertreatment',
  engine: 'Engine',
  fuel: 'Fuel',
  electrical: 'Electrical',
  transmission: 'Transmission',
  emissions: 'Emissions',
  cooling: 'Cooling',
  air_intake: 'Air Intake',
};

interface LibraryRow {
  key: string;
  spn: number;
  fmi: number;
  description: string;
  severity: FaultSeverity;
  count: number;
  jobIds: string[];
  catalog?: FaultCodeCatalogEntry;
}

export default function DiagnosticsLibraryPage() {
  const sessions = useDemo((s) => s.diagnosticSessions);
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);

  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<'all' | FaultSeverity>('all');
  const [system, setSystem] = useState<'all' | FaultCodeCatalogEntry['system']>(
    'all',
  );
  const [openKey, setOpenKey] = useState<string | null>(null);

  const jobIndex = useMemo(() => indexById(jobs), [jobs]);
  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  const sessionByJob = useMemo(
    () => new Map(sessions.map((session) => [session.jobId, session])),
    [sessions],
  );

  const catalogIndex = useMemo(
    () =>
      new Map(
        FAULT_CODE_CATALOG.map((entry) => [`${entry.spn}-${entry.fmi}`, entry]),
      ),
    [],
  );

  const rows = useMemo<LibraryRow[]>(
    () =>
      faultFrequency(sessions).map((fault) => {
        const key = `${fault.spn}-${fault.fmi}`;
        return {
          key,
          spn: fault.spn,
          fmi: fault.fmi,
          description: fault.description,
          severity: fault.severity,
          count: fault.count,
          jobIds: [...new Set(fault.jobIds)],
          catalog: catalogIndex.get(key),
        };
      }),
    [sessions, catalogIndex],
  );

  const systemsPresent = useMemo(() => {
    const set = new Set<FaultCodeCatalogEntry['system']>();
    rows.forEach((row) => {
      if (row.catalog) set.add(row.catalog.system);
    });
    return [...set].sort((a, b) =>
      SYSTEM_LABELS[a].localeCompare(SYSTEM_LABELS[b]),
    );
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows
      .filter((row) => (severity === 'all' ? true : row.severity === severity))
      .filter((row) =>
        system === 'all' ? true : row.catalog?.system === system,
      )
      .filter((row) => {
        if (!needle) return true;
        return [
          `${row.spn}`,
          `${row.fmi}`,
          `spn ${row.spn}`,
          `fmi ${row.fmi}`,
          row.description,
          row.catalog?.typicalRootCause ?? '',
          row.catalog?.typicalRepair ?? '',
        ].some((value) => value.toLowerCase().includes(needle));
      });
  }, [rows, query, severity, system]);

  const activeRow = useMemo(
    () => rows.find((row) => row.key === openKey) ?? null,
    [rows, openKey],
  );

  const criticalCount = rows.filter((row) => row.severity === 'critical').length;
  const totalReadings = rows.reduce((sum, row) => sum + row.count, 0);
  const filtersActive =
    query !== '' || severity !== 'all' || system !== 'all';

  return (
    <div>
      <PageHeader
        title="Diagnostics Library"
        subtitle="Every J1939 code LTEK has pulled, what it usually turns out to be, and what fixed it"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Distinct codes seen"
          value={rows.length}
          hint={`${totalReadings} total readings logged`}
          icon={<Stethoscope className="size-4" />}
        />
        <StatTile
          label="Critical codes"
          value={criticalCount}
          hint="Derate or shutdown risk"
          icon={<Stethoscope className="size-4" />}
          tone={criticalCount > 0 ? 'warning' : 'success'}
        />
        <StatTile
          label="Catalog coverage"
          value={`${rows.filter((row) => row.catalog).length}/${rows.length}`}
          hint="Codes with a documented root cause"
          icon={<Wrench className="size-4" />}
        />
        <StatTile
          label="Diagnostic sessions"
          value={sessions.length}
          hint="Every session in the system"
          icon={<Stethoscope className="size-4" />}
        />
      </div>

      {/* Filters ---------------------------------------------------- */}
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="SPN, FMI or description…"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <select
          value={severity}
          onChange={(event) =>
            setSeverity(event.target.value as typeof severity)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </select>

        <select
          value={system}
          onChange={(event) => setSystem(event.target.value as typeof system)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All systems</option>
          {systemsPresent.map((value) => (
            <option key={value} value={value}>
              {SYSTEM_LABELS[value]}
            </option>
          ))}
        </select>

        {filtersActive ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSeverity('all');
              setSystem('all');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-4" />
            Clear
          </button>
        ) : null}

        <span className="ml-auto text-sm text-slate-500">
          {filtered.length} {pluralize(filtered.length, 'code')}
        </span>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="size-5" />}
            title="No fault codes match"
            description="Try a different SPN, or widen the severity and system filters."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Description</Th>
                <Th>System</Th>
                <Th>Severity</Th>
                <Th align="right">Times seen</Th>
                <Th align="right">Trucks</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <Tr key={row.key} onClick={() => setOpenKey(row.key)}>
                  <Td>
                    <FaultCodeChip
                      reading={{
                        spn: row.spn,
                        fmi: row.fmi,
                        state: 'inactive',
                        severity: row.severity,
                      }}
                    />
                    {row.catalog ? (
                      <p className="mt-1 text-xs text-slate-400">
                        {row.catalog.source} controller
                      </p>
                    ) : null}
                  </Td>
                  <Td>
                    <p className="line-clamp-2 max-w-xl text-slate-600">
                      {row.description}
                    </p>
                  </Td>
                  <Td>
                    {row.catalog ? (
                      <Badge size="sm">
                        {SYSTEM_LABELS[row.catalog.system]}
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Not in catalog
                      </span>
                    )}
                  </Td>
                  <Td>
                    <Badge
                      tone={SEVERITY_CONFIG[row.severity].badge}
                      dot={SEVERITY_CONFIG[row.severity].dot}
                      size="sm"
                    >
                      {SEVERITY_CONFIG[row.severity].label}
                    </Badge>
                  </Td>
                  <Td align="right" className="tabular font-medium">
                    {row.count}
                  </Td>
                  <Td align="right" className="tabular">
                    {row.jobIds.length}
                  </Td>
                  <Td align="right">
                    <ArrowRight className="size-4 text-slate-300" />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      {/* Detail ----------------------------------------------------- */}
      <Modal
        open={activeRow !== null}
        onClose={() => setOpenKey(null)}
        size="lg"
        title={
          activeRow ? faultCode(activeRow.spn, activeRow.fmi) : 'Fault code'
        }
        subtitle={
          activeRow
            ? `Seen ${activeRow.count} ${pluralize(activeRow.count, 'time')} across ${activeRow.jobIds.length} ${pluralize(activeRow.jobIds.length, 'repair order')}`
            : undefined
        }
      >
        {activeRow ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={SEVERITY_CONFIG[activeRow.severity].badge}
                dot={SEVERITY_CONFIG[activeRow.severity].dot}
              >
                {SEVERITY_CONFIG[activeRow.severity].label}
              </Badge>
              {activeRow.catalog ? (
                <>
                  <Badge>{SYSTEM_LABELS[activeRow.catalog.system]}</Badge>
                  <Badge>{activeRow.catalog.source} controller</Badge>
                </>
              ) : null}
            </div>

            <div>
              <SectionTitle>Full description</SectionTitle>
              <p className="text-sm text-slate-700">{activeRow.description}</p>
            </div>

            {activeRow.catalog ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-amber-50 p-3 ring-1 ring-amber-100">
                  <SectionTitle>Typical root cause</SectionTitle>
                  <p className="text-sm text-slate-700">
                    {activeRow.catalog.typicalRootCause}
                  </p>
                </div>
                <div className="rounded-lg bg-ltek-50 p-3 ring-1 ring-ltek-100">
                  <SectionTitle>Typical repair</SectionTitle>
                  <p className="text-sm text-slate-700">
                    {activeRow.catalog.typicalRepair}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500 ring-1 ring-slate-200">
                This code has been read off a truck but is not yet in LTEK&rsquo;s
                reference catalog, so there is no documented root cause on file.
              </div>
            )}

            <div>
              <SectionTitle>Where LTEK has seen it</SectionTitle>
              <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
                {activeRow.jobIds.map((jobId) => {
                  const job = jobIndex.get(jobId);
                  if (!job) return null;
                  const unit = unitIndex.get(job.unitId);
                  const fleet = fleetIndex.get(job.fleetId);
                  const session = sessionByJob.get(job.id);
                  return (
                    <li key={jobId}>
                      <Link
                        href={`/jobs/${jobId}`}
                        className="flex items-start gap-3 px-3 py-2.5 transition-colors hover:bg-slate-50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900">
                            Unit {unit?.unitNumber ?? '—'}
                            <span className="ml-2 font-normal text-slate-500">
                              {unit?.year} {unit?.make} {unit?.model}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {fleet?.name} · {job.jobNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {session?.rootCause
                              ? `Root cause: ${session.rootCause}`
                              : 'Root cause not recorded yet — diagnosis still open.'}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 size-4 shrink-0 text-slate-300" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
