'use client';

import {
  ArrowDownWideNarrow,
  LayoutGrid,
  List,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { Suspense, useMemo, useState } from 'react';
import { JobCard, type JobCardData } from '@/components/jobs/JobCard';
import { EmptyState, PageHeader } from '@/components/shared/Chrome';
import {
  DowntimeClock,
  JobStatusBadge,
  PriorityBadge,
} from '@/components/shared/Domain';
import { Card } from '@/components/ui/Card';
import { Td, TableWrap, Th, Tr } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import {
  JOB_BOARD_COLUMNS,
  JOB_STATUS_CONFIG,
  PRIORITY_CONFIG,
} from '@/lib/constants';
import {
  downtimeMinutes,
  money,
  relativeTime,
  timeOnly,
} from '@/lib/format';
import { indexById, useDemo } from '@/lib/store';
import type { JobPriority, JobStatus } from '@/lib/types';

export default function JobBoardPage() {
  return (
    <Suspense fallback={null}>
      <JobBoard />
    </Suspense>
  );
}

type SortKey =
  | 'downtime'
  | 'priority'
  | 'promised'
  | 'value'
  | 'unit'
  | 'newest';

const SORT_LABELS: Record<SortKey, string> = {
  downtime: 'Longest downtime',
  priority: 'Highest priority',
  promised: 'Promised soonest',
  value: 'Largest estimate',
  unit: 'Unit number',
  newest: 'Most recent',
};

const PRIORITY_WEIGHT: Record<JobPriority, number> = {
  emergency: 0,
  priority: 1,
  normal: 2,
};

/**
 * Promised time with a weekday whenever it is not today — without it, a card
 * due tomorrow at 3 AM reads as if it should sort above one due today at 3 PM.
 */
function promisedLabel(promisedAt: string): string {
  const due = new Date(promisedAt);
  const today = new Date();
  const sameDay = due.toDateString() === today.toDateString();
  return sameDay
    ? timeOnly(promisedAt)
    : `${due.toLocaleDateString('en-US', { weekday: 'short' })} ${timeOnly(promisedAt)}`;
}

/**
 * The value a card is being ordered by, shown on the card so the sort is
 * visible. Omitted where the card already displays that value — downtime,
 * estimate total and unit number are all on screen anyway.
 */
function sortHintFor(card: JobCardData, sort: SortKey): string | undefined {
  switch (sort) {
    case 'priority':
      return PRIORITY_CONFIG[card.job.priority].label;
    case 'promised':
      return card.job.promisedAt
        ? `due ${promisedLabel(card.job.promisedAt)}`
        : 'no promise set';
    case 'newest':
      return relativeTime(card.job.createdAt);
    default:
      return undefined;
  }
}

/** Orders the cards inside a single column. */
function compareCards(a: JobCardData, b: JobCardData, sort: SortKey): number {
  switch (sort) {
    case 'downtime': {
      // Longest on site first; jobs not yet checked in sink to the bottom.
      const left = downtimeMinutes(a.job.checkedInAt, a.job.readyAt) ?? -1;
      const right = downtimeMinutes(b.job.checkedInAt, b.job.readyAt) ?? -1;
      return right - left;
    }
    case 'priority': {
      const delta =
        PRIORITY_WEIGHT[a.job.priority] - PRIORITY_WEIGHT[b.job.priority];
      if (delta !== 0) return delta;
      const left = downtimeMinutes(a.job.checkedInAt, a.job.readyAt) ?? -1;
      const right = downtimeMinutes(b.job.checkedInAt, b.job.readyAt) ?? -1;
      return right - left;
    }
    case 'promised': {
      const left = a.job.promisedAt
        ? new Date(a.job.promisedAt).getTime()
        : Number.POSITIVE_INFINITY;
      const right = b.job.promisedAt
        ? new Date(b.job.promisedAt).getTime()
        : Number.POSITIVE_INFINITY;
      return left - right;
    }
    case 'value':
      return (b.estimate?.total ?? 0) - (a.estimate?.total ?? 0);
    case 'unit':
      return (a.unit?.unitNumber ?? '').localeCompare(
        b.unit?.unitNumber ?? '',
        'en',
        { numeric: true },
      );
    case 'newest':
      return (
        new Date(b.job.createdAt).getTime() - new Date(a.job.createdAt).getTime()
      );
    default:
      return 0;
  }
}

function JobBoard() {
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const staff = useDemo((s) => s.staff);
  const estimates = useDemo((s) => s.estimates);
  const setJobStatus = useDemo((s) => s.setJobStatus);

  const [view, setView] = useState<'board' | 'table'>('board');
  const [query, setQuery] = useState('');
  const [techFilter, setTechFilter] = useState('all');
  const [fleetFilter, setFleetFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState<'all' | 'in_shop' | 'mobile'>('all');
  const [sort, setSort] = useState<SortKey>('downtime');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<JobStatus | null>(null);

  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const staffIndex = useMemo(() => indexById(staff), [staff]);
  const estimateByJob = useMemo(
    () => new Map(estimates.map((estimate) => [estimate.jobId, estimate])),
    [estimates],
  );

  const cards = useMemo<JobCardData[]>(() => {
    const needle = query.trim().toLowerCase();

    return jobs
      .filter((job) => JOB_BOARD_COLUMNS.includes(job.status))
      .filter((job) =>
        techFilter === 'all' ? true : job.assignedTechIds.includes(techFilter),
      )
      .filter((job) => (fleetFilter === 'all' ? true : job.fleetId === fleetFilter))
      .filter((job) =>
        locationFilter === 'all' ? true : job.location === locationFilter,
      )
      .filter((job) => {
        if (!needle) return true;
        const unit = unitIndex.get(job.unitId);
        const fleet = fleetIndex.get(job.fleetId);
        return [
          job.jobNumber,
          job.complaint,
          unit?.unitNumber,
          unit?.make,
          unit?.model,
          unit?.vin,
          fleet?.name,
        ]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(needle));
      })
      .map((job) => ({
        job,
        unit: unitIndex.get(job.unitId),
        fleet: fleetIndex.get(job.fleetId),
        estimate: estimateByJob.get(job.id),
        techs: job.assignedTechIds
          .map((id) => staffIndex.get(id))
          .filter((member): member is NonNullable<typeof member> => Boolean(member)),
      }));
  }, [
    jobs,
    query,
    techFilter,
    fleetFilter,
    locationFilter,
    unitIndex,
    fleetIndex,
    staffIndex,
    estimateByJob,
  ]);

  const byColumn = useMemo(() => {
    const map = new Map<JobStatus, JobCardData[]>();
    JOB_BOARD_COLUMNS.forEach((status) => map.set(status, []));
    cards.forEach((card) => map.get(card.job.status)?.push(card));
    map.forEach((list) => list.sort((a, b) => compareCards(a, b, sort)));
    return map;
  }, [cards, sort]);

  const technicians = useMemo(
    () => staff.filter((member) => member.role === 'technician' || member.role === 'owner'),
    [staff],
  );

  const filtersActive =
    query !== '' ||
    techFilter !== 'all' ||
    fleetFilter !== 'all' ||
    locationFilter !== 'all';

  function clearFilters() {
    setQuery('');
    setTechFilter('all');
    setFleetFilter('all');
    setLocationFilter('all');
  }

  function handleDrop(status: JobStatus) {
    if (draggingId) {
      const job = jobs.find((j) => j.id === draggingId);
      if (job && job.status !== status) {
        setJobStatus(draggingId, status, 'Moved on the board');
      }
    }
    setDraggingId(null);
    setDragOverColumn(null);
  }

  return (
    /* In board view the page fills the shell's main pane so each column can own
       its own scrollbar without the page itself scrolling underneath it. The
       table view falls back to normal document flow. */
    <div className={cn('flex flex-col', view === 'board' && 'h-full min-h-0')}>
      <PageHeader
        className="shrink-0"
        title="Job Board"
        subtitle={`${cards.length} open ${cards.length === 1 ? 'job' : 'jobs'} · sorted by ${SORT_LABELS[sort].toLowerCase()} within each column · drag a card to move it`}
        actions={
          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setView('board')}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'board'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              <LayoutGrid className="size-4" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'table'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              <List className="size-4" />
              Table
            </button>
          </div>
        }
      />

      {/* Filters ---------------------------------------------------- */}
      <div className="mb-4 flex shrink-0 flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Unit, VIN, fleet, RO number…"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <select
          value={techFilter}
          onChange={(event) => setTechFilter(event.target.value)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All technicians</option>
          {technicians.map((tech) => (
            <option key={tech.id} value={tech.id}>
              {tech.name}
            </option>
          ))}
        </select>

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
          value={locationFilter}
          onChange={(event) =>
            setLocationFilter(event.target.value as typeof locationFilter)
          }
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">In shop &amp; mobile</option>
          <option value="in_shop">In shop only</option>
          <option value="mobile">Mobile only</option>
        </select>

        <div className="flex items-center gap-2 rounded-lg bg-white px-2 py-1 ring-1 ring-slate-300">
          <ArrowDownWideNarrow
            className="size-4 shrink-0 text-ltek-600"
            aria-hidden
          />
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Sort
          </span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="Sort jobs within each column"
            className="rounded-md border-0 bg-transparent py-1 pr-1 text-sm font-medium text-slate-800 focus:ring-2 focus:ring-ltek-500"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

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

      {cards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search className="size-5" />}
            title="No jobs match these filters"
            description="Try clearing the search or widening the filters."
          />
        </Card>
      ) : view === 'board' ? (
        <div className="scroll-thin -mx-4 min-h-0 flex-1 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          <div className="flex h-full gap-3">
            {JOB_BOARD_COLUMNS.map((status) => {
              const columnCards = byColumn.get(status) ?? [];
              const config = JOB_STATUS_CONFIG[status];
              return (
                <div
                  key={status}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setDragOverColumn(status);
                  }}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={() => handleDrop(status)}
                  className={cn(
                    'flex h-full min-h-0 w-72 shrink-0 flex-col rounded-xl bg-slate-100/70 transition-colors',
                    dragOverColumn === status && 'bg-ltek-50 ring-2 ring-ltek-300',
                  )}
                >
                  <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className={cn('size-2 rounded-full', config.dot)} />
                      <span className="text-sm font-semibold text-slate-700">
                        {config.label}
                      </span>
                    </div>
                    <span className="tabular rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {columnCards.length}
                    </span>
                  </div>

                  {/* Each column scrolls independently so its header stays put. */}
                  <div className="scroll-thin flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                    {columnCards.length === 0 ? (
                      <p className="px-2 py-6 text-center text-xs text-slate-400">
                        Nothing here
                      </p>
                    ) : (
                      columnCards.map((card) => (
                        <JobCard
                          key={card.job.id}
                          data={card}
                          draggable
                          dragging={draggingId === card.job.id}
                          onDragStart={() => setDraggingId(card.job.id)}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverColumn(null);
                          }}
                          sortHint={sortHintFor(card, sort)}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Unit</Th>
                <Th>Fleet</Th>
                <Th>Complaint</Th>
                <Th>Status</Th>
                <Th>Tech</Th>
                <Th align="right">Estimate</Th>
                <Th align="right">Downtime</Th>
              </tr>
            </thead>
            <tbody>
              {cards.map(({ job, unit, fleet, estimate, techs }) => (
                <Tr key={job.id}>
                  <Td>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="font-semibold text-slate-900 hover:text-ltek-700"
                    >
                      Unit {unit?.unitNumber}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {unit?.year} {unit?.make} {unit?.model} · {job.jobNumber}
                    </p>
                  </Td>
                  <Td>{fleet?.name}</Td>
                  <Td>
                    <p className="line-clamp-2 max-w-md text-slate-600">
                      {job.complaint}
                    </p>
                    <div className="mt-1 flex gap-1.5">
                      <PriorityBadge priority={job.priority} />
                      {job.location === 'mobile' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-violet-700">
                          <MapPin className="size-3" />
                          Mobile
                        </span>
                      ) : null}
                    </div>
                  </Td>
                  <Td>
                    <JobStatusBadge status={job.status} size="sm" />
                  </Td>
                  <Td>
                    {techs.length > 0
                      ? techs.map((t) => t.name).join(', ')
                      : <span className="text-slate-400">Unassigned</span>}
                  </Td>
                  <Td align="right" className="tabular font-medium">
                    {estimate ? money(estimate.total) : '—'}
                  </Td>
                  <Td align="right">
                    <DowntimeClock
                      checkedInAt={job.checkedInAt}
                      readyAt={job.readyAt}
                      promisedAt={job.promisedAt}
                      className="justify-end"
                    />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        </Card>
      )}
    </div>
  );
}
