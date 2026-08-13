'use client';

import { ArrowDownWideNarrow, MapPin, Paperclip, Wrench } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/shared/Chrome';
import { DowntimeClock, PriorityBadge } from '@/components/shared/Domain';
import { cn } from '@/lib/cn';
import { money } from '@/lib/format';
import type { Estimate, Fleet, Job, StaffMember, Unit } from '@/lib/types';

export interface JobCardData {
  job: Job;
  unit?: Unit;
  fleet?: Fleet;
  estimate?: Estimate;
  techs: StaffMember[];
}

export function JobCard({
  data,
  draggable,
  onDragStart,
  onDragEnd,
  dragging,
  sortHint,
}: {
  data: JobCardData;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  dragging?: boolean;
  /** The value the board is currently ordered by, so the sort is visible. */
  sortHint?: ReactNode;
}) {
  const { job, unit, fleet, estimate, techs } = data;

  return (
    <Link
      href={`/jobs/${job.id}`}
      draggable={draggable}
      onDragStart={(event) => {
        // Without this the browser drags the anchor's href as a link.
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', job.id);
        onDragStart?.();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'block rounded-lg bg-white p-3 ring-1 ring-slate-200 transition-shadow',
        'hover:ring-ltek-300 hover:shadow-md',
        dragging && 'opacity-40',
        draggable && 'cursor-grab active:cursor-grabbing',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            Unit {unit?.unitNumber ?? '—'}
          </p>
          <p className="truncate text-xs text-slate-500">
            {unit ? `${unit.year} ${unit.make} ${unit.model}` : job.jobNumber}
          </p>
        </div>
        <span className="tabular shrink-0 font-mono text-[11px] text-slate-400">
          {job.jobNumber}
        </span>
      </div>

      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
        {job.complaint}
      </p>

      <p className="mt-2 truncate text-xs font-medium text-slate-500">
        {fleet?.name}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={job.priority} />
        {job.location === 'mobile' ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 ring-1 ring-violet-200 ring-inset">
            <MapPin className="size-3" />
            Mobile
          </span>
        ) : null}
        {job.poNumber ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            <Paperclip className="size-3" />
            {job.poNumber}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-1.5">
          {techs.length > 0 ? (
            techs.map((tech) => (
              <Avatar key={tech.id} initials={tech.initials} size="sm" />
            ))
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Wrench className="size-3.5" />
              Unassigned
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {sortHint ? (
            <span className="tabular inline-flex items-center gap-1 rounded-full bg-ltek-50 px-1.5 py-0.5 text-[11px] font-semibold text-ltek-700 ring-1 ring-ltek-100 ring-inset">
              <ArrowDownWideNarrow className="size-3" aria-hidden />
              {sortHint}
            </span>
          ) : null}
          {estimate ? (
            <span className="tabular text-xs font-semibold text-slate-700">
              {money(estimate.total)}
            </span>
          ) : null}
          <DowntimeClock
            checkedInAt={job.checkedInAt}
            readyAt={job.readyAt}
            promisedAt={job.promisedAt}
          />
        </div>
      </div>
    </Link>
  );
}
