'use client';

import { CheckCircle2, ClipboardList, HandGrab, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import {
  TechJobCard,
  TechPageHeader,
  TechSectionTitle,
} from '@/components/tech/Bits';
import { SIGNED_IN_TECH_ID, useSignedInTech } from '@/components/tech/Shell';
import { delay, indexById, useDemo } from '@/lib/store';
import { openJobs } from '@/lib/metrics';
import { pluralize } from '@/lib/format';
import type { Job } from '@/lib/types';

const PRIORITY_WEIGHT: Record<Job['priority'], number> = {
  emergency: 0,
  priority: 1,
  normal: 2,
};

function sortForFloor(a: Job, b: Job): number {
  const weight = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  if (weight !== 0) return weight;
  const aTime = new Date(a.checkedInAt ?? a.createdAt).getTime();
  const bTime = new Date(b.checkedInAt ?? b.createdAt).getTime();
  return aTime - bTime;
}

export default function TechJobsPage() {
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const assignTech = useDemo((s) => s.assignTech);
  const tech = useSignedInTech();

  const [pickingUp, setPickingUp] = useState<string | null>(null);

  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  const mine = useMemo(
    () =>
      openJobs(jobs)
        .filter((job) => job.assignedTechIds.includes(SIGNED_IN_TECH_ID))
        .sort(sortForFloor),
    [jobs],
  );

  const unassigned = useMemo(
    () =>
      openJobs(jobs)
        .filter((job) => job.assignedTechIds.length === 0)
        .sort(sortForFloor),
    [jobs],
  );

  const urgent = mine.filter((job) => job.priority !== 'normal').length;

  async function pickUp(jobId: string) {
    setPickingUp(jobId);
    await delay();
    assignTech(jobId, SIGNED_IN_TECH_ID);
    setPickingUp(null);
  }

  return (
    <div>
      <TechPageHeader
        title="My Jobs"
        subtitle={
          tech
            ? `${mine.length} open ${pluralize(mine.length, 'job')} assigned to ${tech.name.split(' ')[0]}${urgent > 0 ? ` · ${urgent} need attention first` : ''}`
            : 'Jobs assigned to you'
        }
      />

      {mine.length === 0 ? (
        <div className="rounded-xl bg-white ring-1 ring-slate-200">
          <EmptyState
            icon={<CheckCircle2 className="size-5" />}
            title="Nothing assigned to you"
            description="Pick up one of the open jobs below, or check the board."
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {mine.map((job) => (
            <li key={job.id}>
              <TechJobCard
                job={job}
                unit={unitIndex.get(job.unitId)}
                fleet={fleetIndex.get(job.fleetId)}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        <TechSectionTitle count={unassigned.length}>
          Open — no tech assigned
        </TechSectionTitle>

        {unassigned.length === 0 ? (
          <div className="rounded-xl bg-white ring-1 ring-slate-200">
            <EmptyState
              icon={<ClipboardList className="size-5" />}
              title="Every job has a tech"
              description="Nothing waiting to be picked up right now."
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {unassigned.map((job) => (
              <li key={job.id}>
                <TechJobCard
                  job={job}
                  unit={unitIndex.get(job.unitId)}
                  fleet={fleetIndex.get(job.fleetId)}
                  footer={
                    <button
                      type="button"
                      onClick={() => pickUp(job.id)}
                      disabled={pickingUp === job.id}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-semibold text-white active:bg-ltek-700 disabled:opacity-60"
                    >
                      {pickingUp === job.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <HandGrab className="size-4" />
                      )}
                      Pick up this job
                    </button>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
